import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:grocery_app/main.dart';
import 'package:grocery_app/models/address.dart';
import 'package:grocery_app/services/address_service.dart';
import 'package:grocery_app/viewmodels/address_viewmodel.dart';
import 'package:grocery_app/services/auth_service.dart';
import 'package:grocery_app/services/token_store.dart';
import 'package:grocery_app/viewmodels/auth_viewmodel.dart';
import 'package:grocery_app/models/grocery_item.dart';
import 'package:grocery_app/models/product.dart';
import 'package:grocery_app/services/product_service.dart';
import 'package:grocery_app/services/grocery_hub_service.dart';
import 'package:grocery_app/services/grocery_service.dart';
import 'package:grocery_app/viewmodels/grocery_viewmodel.dart';
import 'package:grocery_app/views/components/product_card.dart';
import 'package:grocery_app/views/splash_view.dart';
import 'package:grocery_app/views/startup_gate.dart';

/// In-memory stand-in for the backend.
class FakeService implements GroceryService {
  final items = <GroceryItem>[const GroceryItem(id: 1, name: 'Milk')];
  bool failDelete = false;

  @override
  Future<List<GroceryItem>> fetchItems() async => [...items];

  @override
  Future<void> addItem(String name, int quantity) async {
    items.add(
      GroceryItem(id: items.length + 1, name: name, quantity: quantity),
    );
  }

  @override
  Future<void> updateItem(GroceryItem item) async {
    items[items.indexWhere((i) => i.id == item.id)] = item;
  }

  @override
  Future<void> deleteItem(int id) async {
    if (failDelete) throw Exception('offline');
    items.removeWhere((i) => i.id == id);
  }

  @override
  void dispose() {}
}

class FakeProductService implements ProductService {
  @override
  Future<List<Product>> fetchProducts() async => [
    Product.fromJson({
      'id': 1,
      'name': 'Eggs',
      'category': 'Dairy',
      'unit': '12 pieces',
      'dateCreated': '2026-01-02T03:04:05.000Z',
      'dateUpdated': '2026-01-02T03:04:05.000Z',
      'isActive': true,
    }),
  ];

  @override
  void dispose() {}
}

class FakeAddressService implements AddressService {
  final saved = <Map<String, dynamic>>[];
  String? found = '1 Test Street';
  var _nextId = 1;

  @override
  Future<List<Address>> fetchAddresses() async =>
      saved.map(Address.fromJson).toList();

  @override
  Future<void> saveAddress({
    int? id,
    required String label,
    required String address,
    LatLng? point,
  }) async {
    saved.removeWhere((a) => a['id'] == id);
    saved.add({
      'id': id ?? _nextId++,
      'label': label,
      'address': address,
      'latitude': point?.latitude,
      'longitude': point?.longitude,
      'dateCreated': '2026-01-02T03:04:05.000Z',
      'dateUpdated': '2026-01-02T03:04:05.000Z',
      'isActive': true,
    });
  }

  @override
  Future<void> deleteAddress(int id) async =>
      saved.removeWhere((a) => a['id'] == id);

  @override
  Future<String?> lookup(LatLng point) async => found;

  @override
  void dispose() {}
}

class FakeHub implements GroceryHubService {
  final changeController = StreamController<void>.broadcast();

  @override
  Stream<void> get changes => changeController.stream;

  @override
  Stream<bool> get status => const Stream.empty();

  @override
  Future<void> connect() async {}

  @override
  Future<void> dispose() async {}
}

void main() {
  late FakeService service;
  late FakeHub hub;
  late GroceryViewModel viewModel;
  late FakeAddressService addressService;
  late AddressViewModel addresses;

  setUp(() {
    service = FakeService();
    hub = FakeHub();
    viewModel = GroceryViewModel(service, hub)..setUser(1);
    addressService = FakeAddressService();
    addresses = AddressViewModel(addressService)..setUser(1);
  });

  Widget app() => MultiProvider(
    providers: [
      Provider<ProductService>(create: (_) => FakeProductService()),
      ChangeNotifierProvider.value(value: viewModel),
      ChangeNotifierProvider.value(value: addresses),
      ChangeNotifierProvider(
        create:
            (_) => AuthViewModel(AuthService(store: MemoryTokenStore())),
      ),
    ],
    child: const MyApp(),
  );

  /// Starts the app and waits for the splash screen to finish.
  Future<void> launch(WidgetTester tester) async {
    await tester.pumpWidget(app());
    await tester.pump(StartupGate.minimumSplash);
    await tester.pumpAndSettle();
  }

  Future<void> openProducts(WidgetTester tester) async {
    await tester.tap(find.byTooltip('Open navigation menu'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ListTile, 'Products'));
    await tester.pumpAndSettle();
  }

  testWidgets('shows the splash screen before the list', (tester) async {
    await tester.pumpWidget(app());
    expect(find.byType(SplashView), findsOneWidget);
    expect(find.byTooltip('Add item'), findsNothing);

    await tester.pump(StartupGate.minimumSplash);
    await tester.pumpAndSettle();
    expect(find.byType(SplashView), findsNothing);
    expect(find.byTooltip('Add item'), findsOneWidget);
  });

  testWidgets('searches the grocery list', (tester) async {
    service.items.add(const GroceryItem(id: 2, name: 'Bread'));
    await viewModel.loadItems();
    await launch(tester);
    expect(find.text('Milk'), findsOneWidget);
    expect(find.text('Bread'), findsOneWidget);

    await tester.enterText(find.byType(TextField), 'bre');
    await tester.pump();
    expect(find.text('Bread'), findsOneWidget);
    expect(find.text('Milk'), findsNothing);
  });

  testWidgets('the footer opens settings and history', (tester) async {
    service.items.add(
      const GroceryItem(id: 2, name: 'Bread', quantity: 3, isBought: true),
    );
    await viewModel.loadItems();
    await launch(tester);
    // The list is the first screen, with the footer under it.
    expect(find.byTooltip('Add item'), findsOneWidget);
    expect(find.byType(NavigationBar), findsOneWidget);

    await tester.tap(find.descendant(
      of: find.byType(NavigationBar),
      matching: find.text('History'),
    ));
    await tester.pumpAndSettle();
    expect(find.text('Bread'), findsOneWidget);
    expect(find.text('Milk'), findsNothing);

    await tester.tap(find.descendant(
      of: find.byType(NavigationBar),
      matching: find.text('Settings'),
    ));
    await tester.pumpAndSettle();
    expect(find.text('Delivery addresses'), findsOneWidget);

    await tester.tap(find.descendant(
      of: find.byType(NavigationBar),
      matching: find.text('Grocery'),
    ));
    await tester.pumpAndSettle();
    expect(find.byTooltip('Add item'), findsOneWidget);
  });

  testWidgets('adds a product to the grocery list', (tester) async {
    await launch(tester);
    await openProducts(tester);
    expect(find.byType(ProductCard), findsWidgets);

    await tester.tap(find.byTooltip('Add Eggs to list'));
    await tester.pumpAndSettle();

    expect(service.items.map((i) => i.name), contains('Eggs'));
    expect(find.text('Eggs added to your list'), findsOneWidget);
  });

  testWidgets('asks to sign in before adding a product', (tester) async {
    viewModel.setUser(null);
    await launch(tester);
    await openProducts(tester);

    await tester.tap(find.byTooltip('Add Eggs to list'));
    await tester.pumpAndSettle();

    expect(find.text('Sign in to add items'), findsOneWidget);
    expect(service.items.map((i) => i.name), isNot(contains('Eggs')));
  });

  test('signing out clears the list, even with a load still running', () async {
    await viewModel.refresh();
    final lateLoad = viewModel.loadItems();

    viewModel.setUser(null);
    await lateLoad;
    await pumpEventQueue();

    expect(viewModel.items, isEmpty);
    expect(viewModel.isSignedIn, isFalse);
  });

  testWidgets('asks to sign in when signed out', (tester) async {
    viewModel.setUser(null);
    await launch(tester);
    await tester.pumpAndSettle();

    expect(find.text('Sign in to see your list'), findsOneWidget);
    expect(find.byTooltip('Add item'), findsNothing);
  });

  test('reloads when the hub reports a change', () async {
    await viewModel.refresh();
    service.items.add(const GroceryItem(id: 2, name: 'Eggs'));

    hub.changeController.add(null);
    await pumpEventQueue();

    expect(viewModel.items.map((i) => i.name), ['Milk', 'Eggs']);
  });

  test('puts the item back when delete fails', () async {
    await viewModel.refresh();
    service.failDelete = true;

    await viewModel.deleteItem(viewModel.items.first);

    expect(viewModel.items.single.name, 'Milk');
    expect(viewModel.error, contains('Could not delete'));
  });

  testWidgets('shows the list and adds an item', (tester) async {
    await viewModel.refresh();
    await launch(tester);
    expect(find.text('Milk'), findsOneWidget);

    await tester.tap(find.byIcon(Icons.add));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextFormField).first, 'Bread');
    await tester.tap(find.text('Add'));
    await tester.pumpAndSettle();

    expect(find.text('Bread'), findsOneWidget);
  });

  Future<void> openAddresses(WidgetTester tester) async {
    await tester.tap(find.byTooltip('Open navigation menu'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ListTile, 'Delivery Addresses'));
    await tester.pumpAndSettle();
  }

  /// Taps the middle of the map. A single tap waits out the double-tap time.
  Future<void> dropPin(WidgetTester tester) async {
    await tester.tap(find.byType(FlutterMap));
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pumpAndSettle();
  }

  Future<void> saveAddress(WidgetTester tester) async {
    await tester.ensureVisible(find.text('Save address'));
    await tester.tap(find.text('Save address'));
    await tester.pumpAndSettle();
  }

  testWidgets('saves an address filled in from a map pin', (tester) async {
    await launch(tester);
    await openAddresses(tester);
    expect(find.text('No addresses yet'), findsOneWidget);

    await tester.tap(find.byTooltip('Add address'));
    await tester.pumpAndSettle();
    await dropPin(tester);
    expect(find.text('Pin set'), findsOneWidget);
    expect(find.text('1 Test Street'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('label')), 'Home');
    await saveAddress(tester);

    expect(find.text('Home'), findsOneWidget);
    expect(addressService.saved.single['address'], '1 Test Street');
    expect(addressService.saved.single['latitude'], closeTo(14.5995, 0.01));
  });

  testWidgets('keeps a typed address unless asked, and deletes', (
    tester,
  ) async {
    await launch(tester);
    await openAddresses(tester);
    await tester.tap(find.byTooltip('Add address'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const Key('label')), 'Work');
    await tester.enterText(find.byKey(const Key('address')), '5 Rizal Ave');
    await dropPin(tester);
    expect(find.text('Use "1 Test Street"'), findsOneWidget);
    await saveAddress(tester);
    expect(addressService.saved.single['address'], '5 Rizal Ave');

    await tester.tap(find.byTooltip('Delete Work'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Delete'));
    await tester.pumpAndSettle();
    expect(addressService.saved, isEmpty);
    expect(find.text('No addresses yet'), findsOneWidget);
  });

  testWidgets('navbar and sidebar open the other screens', (tester) async {
    await launch(tester);

    await tester.tap(find.byTooltip('Notifications'));
    await tester.pumpAndSettle();
    expect(find.text('No notifications yet'), findsOneWidget);

    await tester.tap(find.byTooltip('Profile'));
    await tester.pumpAndSettle();
    expect(find.text("Don't have an account? Sign up"), findsOneWidget);

    await tester.tap(find.byTooltip('Open navigation menu'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ListTile, 'Grocery List'));
    await tester.pumpAndSettle();
    expect(find.byTooltip('Add item'), findsOneWidget);
  });
}
