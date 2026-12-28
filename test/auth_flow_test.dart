import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:provider/provider.dart';

import 'package:grocery_app/models/user.dart';
import 'package:grocery_app/services/auth_service.dart';
import 'package:grocery_app/services/token_store.dart';
import 'package:grocery_app/viewmodels/auth_viewmodel.dart';
import 'package:grocery_app/views/account_view.dart';
import 'package:grocery_app/views/app_routes.dart';
import 'package:grocery_app/views/change_password_view.dart';
import 'package:grocery_app/views/forgot_password_view.dart';
import 'package:grocery_app/views/widgets/login_form.dart';

/// Records what login was given. It never finishes until [answer] is used.
class _RecordingAuthService extends AuthService {
  _RecordingAuthService() : super(store: MemoryTokenStore());

  final calls = <(String, String)>[];
  final answer = Completer<User>();

  @override
  Future<User> login(String username, String password) {
    calls.add((username, password));
    return answer.future;
  }
}

/// A server with one reset link, "good-token".
class _ResetServer {
  final requests = <(String, Map<String, dynamic>)>[];

  /// Set to refuse the new password, as for a link that has since expired.
  bool refuseReset = false;

  static const _invalid =
      '{"error":"That reset link is invalid or has expired"}';

  Iterable<String> get paths => requests.map((r) => r.$1);

  late final client = MockClient((request) async {
    final path = request.url.pathSegments.last;
    final body = jsonDecode(request.body) as Map<String, dynamic>;
    requests.add((path, body));
    switch (path) {
      case 'forgot-password':
        return http.Response('{"message":"sent"}', 200);
      case 'verify-reset-token':
        return body['token'] == 'good-token'
            ? http.Response('{"email":"ana@example.com"}', 200)
            : http.Response(_invalid, 400);
      case 'reset-password':
        return refuseReset
            ? http.Response(_invalid, 400)
            : http.Response('', 204);
      default:
        return http.Response('{"error":"Unexpected request"}', 500);
    }
  });
}

Future<void> _open(WidgetTester tester, AuthService service) {
  return tester.pumpWidget(
    ChangeNotifierProvider(
      create: (_) => AuthViewModel(service),
      child: MaterialApp(
        home: const AccountView(),
        routes: {
          AppRoutes.account: (_) => const AccountView(),
          AppRoutes.forgotPassword: (_) => const ForgotPasswordView(),
          AppRoutes.changePassword: ChangePasswordView.fromRoute,
        },
      ),
    ),
  );
}

AuthService _serviceFor(_ResetServer server) {
  return AuthService(client: server.client, store: MemoryTokenStore());
}

Future<void> _enter(WidgetTester tester, String field, String text) {
  return tester.enterText(find.byKey(Key(field)), text);
}

Future<void> _tap(WidgetTester tester, String label) async {
  await tester.ensureVisible(find.text(label));
  await tester.tap(find.text(label));
  await tester.pumpAndSettle();
}

/// From sign-in to the change password screen, with a good link.
Future<void> _verifyEmail(WidgetTester tester) async {
  await _tap(tester, 'Forgot password?');
  await _tap(tester, 'I already have a reset link');
  await _enter(tester, 'link', 'http://localhost:5174/#reset=good-token');
  await _tap(tester, 'Verify');
}

void main() {
  group('login', () {
    testWidgets('gets the username and password, once', (tester) async {
      final service = _RecordingAuthService();
      await _open(tester, service);

      // A blank username or an empty password is not sent.
      await _enter(tester, 'username', '   ');
      await _tap(tester, 'Sign in');
      expect(find.text('Required'), findsNWidgets(2));
      expect(service.calls, isEmpty);

      await _enter(tester, 'username', '  ana@example.com ');
      await _enter(tester, 'password', ' pass word ');
      await tester.tap(find.byType(FilledButton));
      await tester.pump();

      // Busy: a second tap does nothing.
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      await tester.tap(find.byType(FilledButton));
      await tester.pump();
      // The username is trimmed. Spaces in a password count.
      expect(service.calls, [('ana@example.com', ' pass word ')]);

      service.answer.completeError(
        const AuthException('Wrong email or password', status: 401),
      );
      await tester.pumpAndSettle();
      expect(find.text('Wrong email or password'), findsOneWidget);
      expect(find.byType(CircularProgressIndicator), findsNothing);
    });

    testWidgets('can show and hide the password', (tester) async {
      await _open(tester, _RecordingAuthService());
      bool hidden() =>
          tester
              .widget<EditableText>(
                find.descendant(
                  of: find.byKey(const Key('password')),
                  matching: find.byType(EditableText),
                ),
              )
              .obscureText;

      expect(hidden(), isTrue);
      await tester.tap(find.byTooltip('Show password'));
      await tester.pump();
      expect(hidden(), isFalse);
      await tester.tap(find.byTooltip('Hide password'));
      await tester.pump();
      expect(hidden(), isTrue);
    });
  });

  group('forgot password', () {
    testWidgets('moves on only after the email is verified', (tester) async {
      final server = _ResetServer();
      await _open(tester, _serviceFor(server));
      await _tap(tester, 'Forgot password?');

      await _enter(tester, 'email', 'ana@');
      await _tap(tester, 'Send verification email');
      expect(find.text('Enter an email'), findsOneWidget);
      expect(server.requests, isEmpty);

      await _enter(tester, 'email', ' ana@example.com ');
      await _tap(tester, 'Send verification email');
      expect(server.requests.single.$2, {'email': 'ana@example.com'});
      expect(find.byType(ChangePasswordView), findsNothing);

      await _enter(tester, 'link', 'http://localhost:5174/#reset=wrong');
      await _tap(tester, 'Verify');
      expect(
        find.text('That reset link is invalid or has expired'),
        findsOneWidget,
      );
      expect(find.byType(ChangePasswordView), findsNothing);

      await _enter(tester, 'link', 'http://localhost:5174/#reset=good-token');
      await _tap(tester, 'Verify');
      expect(find.byType(ChangePasswordView), findsOneWidget);
      expect(find.text('Email verified: ana@example.com'), findsOneWidget);
    });

    testWidgets('keeps an unverified visitor off change password', (
      tester,
    ) async {
      await _open(tester, _serviceFor(_ResetServer()));

      tester
          .state<NavigatorState>(find.byType(Navigator))
          .pushNamed(AppRoutes.changePassword);
      await tester.pumpAndSettle();

      expect(find.byType(ChangePasswordView), findsNothing);
      expect(find.byType(ForgotPasswordView), findsOneWidget);
    });
  });

  group('change password', () {
    testWidgets('needs both passwords to match, then returns to sign-in', (
      tester,
    ) async {
      final server = _ResetServer();
      await _open(tester, _serviceFor(server));
      await _verifyEmail(tester);

      await _tap(tester, 'Change password');
      expect(find.text('Use 8 to 72 characters'), findsOneWidget);
      expect(find.text('Required'), findsOneWidget);

      await _enter(tester, 'password', 'new-pass-123');
      await _enter(tester, 'confirmPassword', 'new-pass-124');
      await _tap(tester, 'Change password');
      expect(find.text('Does not match'), findsOneWidget);
      expect(server.paths, isNot(contains('reset-password')));

      await _enter(tester, 'confirmPassword', 'new-pass-123');
      await _tap(tester, 'Change password');
      expect(server.requests.last.$2, {
        'token': 'good-token',
        'password': 'new-pass-123',
      });
      expect(find.byType(ChangePasswordView), findsNothing);
      expect(find.byType(LoginForm), findsOneWidget);
      expect(
        find.text('Password changed. Sign in with your new password'),
        findsOneWidget,
      );
    });

    testWidgets('shows why the server refused and stays open', (tester) async {
      final server = _ResetServer()..refuseReset = true;
      await _open(tester, _serviceFor(server));
      await _verifyEmail(tester);

      await _enter(tester, 'password', 'new-pass-123');
      await _enter(tester, 'confirmPassword', 'new-pass-123');
      await _tap(tester, 'Change password');

      expect(
        find.text('That reset link is invalid or has expired'),
        findsOneWidget,
      );
      expect(find.byType(ChangePasswordView), findsOneWidget);
    });
  });
}
