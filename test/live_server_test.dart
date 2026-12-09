// Runs the app's services against a real server. Skipped by default because
// it creates accounts, so only point it at a throwaway database:
//
// flutter test test/live_server_test.dart --dart-define=LIVE_API_TEST=true
//   --dart-define=API_BASE_URL=http://localhost:5002
import 'package:flutter_test/flutter_test.dart';

import 'package:grocery_app/services/auth_service.dart';
import 'package:grocery_app/services/grocery_service.dart';
import 'package:grocery_app/services/product_service.dart';
import 'package:grocery_app/services/token_store.dart';

const _enabled = bool.fromEnvironment('LIVE_API_TEST');

Future<(AuthService, GroceryService, MemoryTokenStore)> _signUp(
  String name,
) async {
  final store = MemoryTokenStore();
  final auth = AuthService(store: store);
  await auth.register(
    firstName: name,
    lastName: 'Test',
    email: '$name-${DateTime.now().microsecondsSinceEpoch}@example.com',
    password: 'test-pass-123',
  );
  return (auth, GroceryService(auth), store);
}

void main() {
  test('loads the products', () async {
    final products = await ProductService().fetchProducts();
    expect(products.map((p) => p.name), contains('Eggs'));
  }, skip: _enabled ? false : 'needs a running test server');

  test('keeps each user to their own list', () async {
    final (_, ana, anaStore) = await _signUp('ana');
    final (_, ben, _) = await _signUp('ben');

    await ana.addItem('Milk', 2);
    final item = (await ana.fetchItems()).single;
    expect(item.name, 'Milk');
    expect(await ben.fetchItems(), isEmpty);
    await expectLater(ben.updateItem(item), throwsException);
    await expectLater(ben.deleteItem(item.id), throwsException);

    // A bad access token is renewed with the refresh token.
    final tokens = (await anaStore.read())!;
    await anaStore.write(Tokens(access: 'expired', refresh: tokens.refresh));
    await ana.updateItem(item.copyWith(isBought: true));
    expect((await ana.fetchItems()).single.isBought, isTrue);
    expect((await anaStore.read())!.refresh, isNot(tokens.refresh));

    await ana.deleteItem(item.id);
    expect(await ana.fetchItems(), isEmpty);
  }, skip: _enabled ? false : 'needs a running test server');
}
