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

  Future<void> login(String username, String password) {
    return _signIn(() => _service.login(username.trim(), password));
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

  /// Emails a reset link. Returns the problem, or null when the request was
  /// accepted.
  Future<String?> sendPasswordResetVerification(String email) {
    return _attempt(() => _service.sendPasswordResetVerification(email.trim()));
  }

  /// Checks a pasted reset link. Returns the verified reset, or the problem.
  Future<({VerifiedReset? reset, String? error})> verifyPasswordReset(
    String link,
  ) async {
    VerifiedReset? reset;
    final error = await _attempt(() async {
      reset = await _service.verifyPasswordReset(resetTokenFrom(link));
    });
    return (reset: reset, error: error);
  }

  /// The token in what was pasted: the whole reset link, or just the code.
  static String resetTokenFrom(String input) {
    final text = input.trim();
    final at = text.lastIndexOf('reset=');
    if (at < 0) return text;
    return text.substring(at + 'reset='.length).split(RegExp(r'[&\s]')).first;
  }

  /// Sets the new password. Returns the problem, or null when it worked.
  Future<String?> resetPassword(VerifiedReset reset, String password) {
    return _attempt(() => _service.resetPassword(reset.token, password));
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

  /// Runs a request that leaves who is signed in alone. Returns the problem,
  /// or null when it worked.
  Future<String?> _attempt(Future<void> Function() request) async {
    try {
      await request();
      return null;
    } on AuthException catch (e) {
      return e.message;
    } catch (e) {
      debugPrint('Password reset request failed: $e');
      return 'Cannot reach the server';
    }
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
