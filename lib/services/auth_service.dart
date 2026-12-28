import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../models/user.dart';
import 'token_store.dart';

class AuthException implements Exception {
  const AuthException(this.message, {this.status});

  final String message;
  final int? status;

  @override
  String toString() => message;
}

/// A reset link the server has accepted. Only [AuthService] can make one, so
/// holding it shows the email verification happened.
class VerifiedReset {
  const VerifiedReset._(this.email, this.token);

  final String email;
  final String token;
}

/// Talks to the admin server and looks after the access and refresh tokens.
class AuthService {
  AuthService({http.Client? client, TokenStore? store})
    : _client = client ?? http.Client(),
      _store = store ?? SecureTokenStore();

  final http.Client _client;
  final TokenStore _store;
  Future<User>? _refreshing;

  /// Called when the server rejects the refresh token.
  void Function()? onSessionExpired;

  static const _timeout = Duration(seconds: 15);

  /// Accounts are named by their email address, so that is the [username].
  /// Throws an [AuthException] when the server refuses them.
  Future<User> login(String username, String password) {
    return _startSession('login', {'email': username, 'password': password});
  }

  Future<User> register({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
  }) {
    return _startSession('register', {
      'firstName': firstName,
      'lastName': lastName,
      'email': email,
      'password': password,
    });
  }

  /// Emails a reset link. Succeeds whether or not the email has an account.
  Future<void> sendPasswordResetVerification(String email) async {
    _decode(await _post('forgot-password', {'email': email}));
  }

  /// Checks the token from a reset link, without using it up.
  Future<VerifiedReset> verifyPasswordReset(String token) async {
    final data = _decode(await _post('verify-reset-token', {'token': token}));
    return VerifiedReset._(data['email'] as String, token);
  }

  /// Sets a new password with the token from a reset link. The server ends
  /// every session, so the user signs in again afterwards.
  Future<void> resetPassword(String token, String password) async {
    final response = await _post('reset-password', {
      'token': token,
      'password': password,
    });
    // Success has no body, so only a failure is read.
    if (response.statusCode >= 200 && response.statusCode < 300) return;
    _decode(response);
  }

  /// The user from the last session, or null if there is none to resume.
  Future<User?> restore() async {
    if (await _store.read() == null) return null;
    return refresh();
  }

  /// A refresh token works once, so callers share one request.
  Future<User> refresh() {
    return _refreshing ??= _refresh().whenComplete(() => _refreshing = null);
  }

  /// Reads the signed-in user, renewing an expired access token.
  Future<User> currentUser() async {
    final tokens = await _store.read();
    if (tokens == null) throw const AuthException('Please sign in again');

    final response = await _client
        .get(
          Uri.parse('${ApiConfig.authUrl}/me'),
          headers: {'Authorization': 'Bearer ${tokens.access}'},
        )
        .timeout(_timeout);
    if (response.statusCode == 401) return refresh();
    return User.fromJson(_decode(response));
  }

  /// Sends a request with the access token, renewing it once if expired.
  Future<http.Response> authorized(
    Future<http.Response> Function(Map<String, String> headers) send,
  ) async {
    final tokens = await _requireTokens();
    final response = await send(_bearer(tokens));
    if (response.statusCode != 401) return response;

    // Another request may have renewed the token while this one was out.
    if ((await _requireTokens()).access == tokens.access) await refresh();
    return send(_bearer(await _requireTokens()));
  }

  Future<void> logout() async {
    // Let a running refresh finish, or it would save tokens after sign-out.
    try {
      await _refreshing;
    } catch (_) {}
    final tokens = await _store.read();
    await _store.clear();
    if (tokens == null) return;
    try {
      await _post('logout', {'refreshToken': tokens.refresh});
    } catch (_) {
      // Signed out on this device even if the server is unreachable.
    }
  }

  void dispose() => _client.close();

  Future<Tokens> _requireTokens() async {
    final tokens = await _store.read();
    if (tokens == null) {
      throw const AuthException('Please sign in again', status: 401);
    }
    return tokens;
  }

  Map<String, String> _bearer(Tokens tokens) {
    return {'Authorization': 'Bearer ${tokens.access}'};
  }

  Future<User> _refresh() async {
    final tokens = await _requireTokens();
    try {
      return await _startSession('refresh', {'refreshToken': tokens.refresh});
    } on AuthException catch (e) {
      // Only a rejected token ends the session, not a server error.
      if (e.status == 401) {
        await _store.clear();
        onSessionExpired?.call();
      }
      rethrow;
    }
  }

  Future<User> _startSession(String path, Map<String, String> body) async {
    final data = _decode(await _post(path, body));
    await _store.write(
      Tokens(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      ),
    );
    return User.fromJson(data['user'] as Map<String, dynamic>);
  }

  Future<http.Response> _post(String path, Map<String, String> body) {
    return _client
        .post(
          Uri.parse('${ApiConfig.authUrl}/$path'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode(body),
        )
        .timeout(_timeout);
  }

  Map<String, dynamic> _decode(http.Response response) {
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw AuthException(
        data['error'] as String? ?? 'Request failed',
        status: response.statusCode,
      );
    }
    return data;
  }
}
