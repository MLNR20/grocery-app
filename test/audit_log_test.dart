import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:provider/provider.dart';

import 'package:grocery_app/services/audit_log_service.dart';
import 'package:grocery_app/services/auth_service.dart';
import 'package:grocery_app/services/token_store.dart';
import 'package:grocery_app/viewmodels/auth_viewmodel.dart';
import 'package:grocery_app/views/audit_log_view.dart';

const _stamps = {
  'dateCreated': '2026-01-02T03:04:05.000Z',
  'dateUpdated': '2026-01-02T03:04:05.000Z',
  'isActive': true,
};

const _ana = {'firstName': 'Ana', 'lastName': 'Cruz', 'email': 'ana@x.test'};

Map<String, dynamic> _entry(
  int id, {
  Map<String, dynamic>? user = _ana,
  String action = 'update',
  int status = 200,
}) => {
  ..._stamps,
  'id': id,
  'userId': user == null ? null : 1,
  'user': user,
  'action': action,
  'method': 'PUT',
  'resource': 'admin/groceries',
  'entityId': '$id',
  'path': '/api/admin/groceries/$id',
  'statusCode': status,
  'fields': ['name', 'quantity'],
  'ip': '127.0.0.1',
  'userAgent': null,
  'durationMs': 12,
};

/// Signs in with [role], then opens the screen. [log] answers the log requests.
Future<AuthViewModel> _open(
  WidgetTester tester,
  String role,
  Future<http.Response> Function(http.Request request) log,
) async {
  tester.view.physicalSize = const Size(360, 700);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);

  final client = MockClient((request) async {
    if (request.url.path.startsWith('/api/admin/audit-logs')) {
      return log(request);
    }
    if (request.url.path.endsWith('/logout')) return http.Response('', 204);
    final user = {
      ..._stamps,
      ..._ana,
      'id': 1,
      'role': {..._stamps, 'id': 'r', 'name': role},
    };
    return http.Response(
      jsonEncode({'accessToken': 'a', 'refreshToken': 'r2', 'user': user}),
      200,
    );
  });
  final store = MemoryTokenStore();
  await store.write(const Tokens(access: 'a', refresh: 'r'));
  final authService = AuthService(client: client, store: store);
  final auth = AuthViewModel(authService);
  await auth.restore();

  await tester.pumpWidget(
    MultiProvider(
      providers: [
        Provider(create: (_) => AuditLogService(authService, client: client)),
        ChangeNotifierProvider.value(value: auth),
      ],
      child: const MaterialApp(home: AuditLogView()),
    ),
  );
  await tester.pumpAndSettle();
  return auth;
}

http.Response _page(
  List<Map<String, dynamic>> items, {
  int page = 1,
  int totalPages = 1,
}) => http.Response(
  jsonEncode({
    'items': items,
    'page': page,
    'limit': AuditLogService.pageSize,
    'total': items.length,
    'totalPages': totalPages,
  }),
  200,
);

void main() {
  testWidgets('lists entries and shows the details of one', (tester) async {
    await _open(tester, 'admin', (request) async {
      expect(request.method, 'GET');
      expect(request.headers['Authorization'], 'Bearer a');
      return _page([
        _entry(2),
        _entry(1, user: null, action: 'login', status: 401),
      ]);
    });

    expect(find.text('update · admin/groceries #2'), findsOneWidget);
    expect(find.textContaining('Not signed in'), findsOneWidget);
    expect(find.byIcon(Icons.error_outline), findsOneWidget);
    expect(find.text('Fields sent: name, quantity'), findsNothing);

    await tester.tap(find.text('update · admin/groceries #2'));
    await tester.pumpAndSettle();
    expect(find.text('Fields sent: name, quantity'), findsOneWidget);
    expect(find.text('Request: PUT /api/admin/groceries/2'), findsOneWidget);
  });

  testWidgets('pages and searches on the server', (tester) async {
    final asked = <Map<String, String>>[];
    await _open(tester, 'admin', (request) async {
      final query = request.url.queryParameters;
      asked.add(query);
      if (query['search'] == 'nothing') return _page([], totalPages: 0);
      final page = int.parse(query['page']!);
      return _page([_entry(page)], page: page, totalPages: 2);
    });
    expect(find.text('Page 1 of 2'), findsOneWidget);

    await tester.tap(find.byTooltip('Older entries'));
    await tester.pumpAndSettle();
    expect(find.text('Page 2 of 2'), findsOneWidget);
    expect(asked.last['page'], '2');

    await tester.enterText(find.byType(TextField), 'nothing');
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
    // A new search starts from the first page.
    expect(asked.last, {'page': '1', 'limit': '20', 'search': 'nothing'});
    expect(find.text('Nothing matches your search'), findsOneWidget);
  });

  testWidgets('offers a retry when the log cannot be loaded', (tester) async {
    var fail = true;
    await _open(tester, 'admin', (_) async {
      return fail ? http.Response('{"error":"down"}', 500) : _page([_entry(7)]);
    });
    expect(find.text('Could not load the audit log'), findsOneWidget);

    fail = false;
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(find.text('update · admin/groceries #7'), findsOneWidget);
  });

  testWidgets('keeps the log from anyone but an admin', (tester) async {
    await _open(tester, 'customer', (_) async => fail('must not ask'));
    expect(find.text('Only admins can see the audit log'), findsOneWidget);
  });

  testWidgets('clears the log on sign-out', (tester) async {
    final auth = await _open(tester, 'admin', (_) async => _page([_entry(3)]));
    expect(find.text('update · admin/groceries #3'), findsOneWidget);

    await auth.logout();
    await tester.pumpAndSettle();
    expect(find.text('update · admin/groceries #3'), findsNothing);
    expect(find.text('Only admins can see the audit log'), findsOneWidget);
  });
}
