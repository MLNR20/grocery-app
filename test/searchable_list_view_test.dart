import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:grocery_app/views/components/searchable_list_view.dart';

// Not a string, to show the list does not care what it holds.
typedef Fruit = ({int id, String name, String colour});

const fruit = <Fruit>[
  (id: 1, name: 'Apple', colour: 'red'),
  (id: 2, name: 'Banana', colour: 'yellow'),
  (id: 3, name: 'Cherry', colour: 'red'),
];

Widget host({
  List<Fruit> items = fruit,
  String Function(Fruit)? searchText,
  String? emptyMessage = 'Nothing here yet',
  Future<void> Function()? onRefresh,
}) {
  return MaterialApp(
    home: Scaffold(
      body: SearchableListView<Fruit>(
        items: items,
        searchText: searchText ?? (f) => f.name,
        searchHint: 'Search fruit',
        emptyMessage: emptyMessage,
        onRefresh: onRefresh,
        itemBuilder: (context, f) => ListTile(title: Text(f.name)),
      ),
    ),
  );
}

void main() {
  testWidgets('shows every item until something is typed', (tester) async {
    await tester.pumpWidget(host());
    expect(find.byType(ListTile), findsNWidgets(3));
    expect(find.byTooltip('Clear search'), findsNothing);
  });

  testWidgets('keeps the items that match, ignoring capitals', (tester) async {
    await tester.pumpWidget(host());

    await tester.enterText(find.byType(TextField), '  AN ');
    await tester.pump();
    expect(find.text('Banana'), findsOneWidget);
    expect(find.text('Apple'), findsNothing);
    expect(find.text('Cherry'), findsNothing);
  });

  testWidgets('searches whatever text it is told to', (tester) async {
    await tester.pumpWidget(host(searchText: (f) => '${f.name} ${f.colour}'));

    await tester.enterText(find.byType(TextField), 'red');
    await tester.pump();
    expect(find.text('Apple'), findsOneWidget);
    expect(find.text('Cherry'), findsOneWidget);
    expect(find.text('Banana'), findsNothing);
  });

  testWidgets('says so when nothing matches, and clearing restores all', (
    tester,
  ) async {
    await tester.pumpWidget(host());

    await tester.enterText(find.byType(TextField), 'zzz');
    await tester.pump();
    expect(find.text('Nothing matches your search'), findsOneWidget);
    expect(find.byType(ListTile), findsNothing);

    await tester.tap(find.byTooltip('Clear search'));
    await tester.pump();
    expect(find.byType(ListTile), findsNWidgets(3));
  });

  testWidgets('shows the empty message, or nothing, with no items', (
    tester,
  ) async {
    await tester.pumpWidget(host(items: const []));
    expect(find.text('Nothing here yet'), findsOneWidget);
    expect(find.byType(TextField), findsNothing);

    await tester.pumpWidget(host(items: const [], emptyMessage: null));
    expect(find.text('Nothing here yet'), findsNothing);
  });

  testWidgets('keeps the search when the items change', (tester) async {
    await tester.pumpWidget(host());
    await tester.enterText(find.byType(TextField), 'an');
    await tester.pump();

    await tester.pumpWidget(
      host(items: [...fruit, (id: 4, name: 'Mango', colour: 'orange')]),
    );
    expect(find.text('Banana'), findsOneWidget);
    expect(find.text('Mango'), findsOneWidget);
    expect(find.text('Apple'), findsNothing);
  });

  testWidgets('pulling down refreshes, even on an empty list', (tester) async {
    var refreshed = 0;
    await tester.pumpWidget(
      host(items: const [], onRefresh: () async => refreshed++),
    );

    await tester.fling(find.byType(ListView), const Offset(0, 400), 1000);
    await tester.pumpAndSettle();
    expect(refreshed, 1);
  });
}
