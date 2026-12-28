import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:provider/provider.dart';

import 'package:grocery_app/services/auth_service.dart';
import 'package:grocery_app/services/token_store.dart';
import 'package:grocery_app/viewmodels/auth_viewmodel.dart';
import 'package:grocery_app/views/account_view.dart';
import 'package:grocery_app/views/app_routes.dart';
import 'package:grocery_app/views/register_view.dart';

const _stamps = {
  'dateCreated': '2026-01-02T03:04:05.000Z',
  'dateUpdated': '2026-01-02T03:04:05.000Z',
  'isActive': true,
};

Future<void> _open(WidgetTester tester, MockClient client) {
  return tester.pumpWidget(
    ChangeNotifierProvider(
      create: (_) => AuthViewModel(
        AuthService(client: client, store: MemoryTokenStore()),
      ),
      child: MaterialApp(
        home: const AccountView(),
        routes: {AppRoutes.register: (_) => const RegisterView()},
      ),
    ),
  );
}

void main() {
  test('renews an expired access token', () async {
    final calls = <String>[];
    final client = MockClient((request) async {
      calls.add(request.url.pathSegments.last);
      if (request.url.path.endsWith('/me')) {
        return http.Response('{"error":"Session expired or invalid"}', 401);
      }
      final user = {
        ..._stamps,
        'id': 1,
        'firstName': 'Ana',
        'lastName': 'Cruz',
        'email': 'ana@example.com',
        'role': {
          ..._stamps,
          'id': '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
          'name': 'customer',
        },
      };
      return http.Response(
        jsonEncode({'accessToken': 'new', 'refreshToken': 'r2', 'user': user}),
        200,
      );
    });
    final store = MemoryTokenStore();
    await store.write(const Tokens(access: 'old', refresh: 'r1'));

    final user = await AuthService(client: client, store: store).currentUser();

    expect(user.firstName, 'Ana');
    expect(calls, ['me', 'refresh']);
    expect((await store.read())!.refresh, 'r2');
  });

  testWidgets('creates an account and shows it', (tester) async {
    final client = MockClient((request) async {
      expect(request.url.path, '/api/auth/register');
      final sent = jsonDecode(request.body) as Map<String, dynamic>;
      // The confirmation stays in the app.
      expect(sent.containsKey('confirmPassword'), isFalse);
      final user = {
        ...sent,
        ..._stamps,
        'id': 1,
        'role': {
          ..._stamps,
          'id': '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
          'name': 'customer',
        },
      };
      return http.Response(jsonEncode({'accessToken': 'a', 'refreshToken': 'r', 'user': user}), 201);
    });
    await _open(tester, client);

    await tester.tap(find.text("Don't have an account? Sign up"));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('firstName')), 'Ana');
    await tester.enterText(find.byKey(const Key('lastName')), 'Cruz');
    await tester.enterText(find.byKey(const Key('email')), 'ana@example.com');
    await tester.enterText(find.byKey(const Key('password')), 'test-pass-123');
    await tester.enterText(find.byKey(const Key('confirmPassword')), 'typo');
    await tester.ensureVisible(find.text('Sign up'));
    await tester.tap(find.text('Sign up'));
    await tester.pumpAndSettle();
    expect(find.text('Does not match'), findsOneWidget);

    await tester.enterText(
      find.byKey(const Key('confirmPassword')),
      'test-pass-123',
    );
    await tester.ensureVisible(find.text('Sign up'));
    await tester.tap(find.text('Sign up'));
    await tester.pumpAndSettle();

    expect(find.text('Ana'), findsOneWidget);
    expect(find.text('customer'), findsOneWidget);
  });

  testWidgets('shows the server error when sign-in fails', (tester) async {
    final client = MockClient(
      (_) async =>
          http.Response('{"error":"Wrong email or password"}', 401),
    );
    await _open(tester, client);

    await tester.enterText(find.byKey(const Key('username')), 'ana@example.com');
    await tester.enterText(find.byKey(const Key('password')), 'nope');
    await tester.tap(find.text('Sign in'));
    await tester.pumpAndSettle();

    expect(find.text('Wrong email or password'), findsOneWidget);
  });

  test('reads the token from a pasted reset link or a bare code', () {
    String token(String input) => AuthViewModel.resetTokenFrom(input);
    expect(token('http://localhost:5174/#reset=abc123'), 'abc123');
    expect(token('  see http://x/#reset=abc123&x=1 thanks'), 'abc123');
    expect(token(' abc123 '), 'abc123');
  });
}
