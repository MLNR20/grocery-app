import 'package:flutter/foundation.dart';

import '../models/user.dart';
import '../services/auth_service.dart';

/// Who is signed in.
class AuthViewModel extends ChangeNotifier {
  AuthViewModel(this._service) {
    _service.onSessionExpired = _sessionExpired;
  }

  final AuthService _service;

  User? _user;
  bool _isBusy = false;
  String? _error;
  bool _isRestoring = false;

  User? get user => _user;
  bool get isBusy => _isBusy;
  String? get error => _error;
  bool get isRestoring => _isRestoring;

  Future<void> login(String email, String password) {
    return _signIn(() => _service.login(email.trim(), password));
  }

  Future<void> register({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
  }) {
    return _signIn(
      () => _service.register(
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password: password,
      ),
    );
  }

  /// Asks for a password reset link. Returns what to tell the user.
  Future<String> forgotPassword(String email) async {
    try {
      await _service.forgotPassword(email.trim());
      return 'If that email has an account, a reset link was sent';
    } on AuthException catch (e) {
      return e.message;
    } catch (e) {
      debugPrint('Password reset request failed: $e');
      return 'Cannot reach the server';
    }
  }

  /// Resumes the saved session when the app starts.
  Future<void> restore() async {
    _isRestoring = true;
    await _signIn(_service.restore);
    _isRestoring = false;
    notifyListeners();
  }

  /// Reloads the account details from the server.
  Future<void> reload() => _signIn(_service.currentUser);

  Future<void> logout() async {
    _user = null;
    _error = null;
    notifyListeners();
    await _service.logout();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }

  void _sessionExpired() {
    if (_user == null) return;
    _user = null;
    _error = 'Please sign in again';
    notifyListeners();
  }

  Future<void> _signIn(Future<User?> Function() request) async {
    if (_isBusy) return;
    _isBusy = true;
    _error = null;
    notifyListeners();

    try {
      _user = await request();
    } on AuthException catch (e) {
      _error = e.message;
      if (e.status == 401) _user = null;
    } catch (e) {
      _error = 'Cannot reach the server';
      debugPrint('Auth request failed: $e');
    }

    _isBusy = false;
    notifyListeners();
  }

  @override
  void dispose() {
    _service.dispose();
    super.dispose();
  }
}
