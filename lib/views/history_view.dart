import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/grocery_item.dart';
import '../viewmodels/grocery_viewmodel.dart';
import 'components/app_scaffold.dart';
import 'components/product_card.dart';
import 'components/searchable_list_view.dart';

/// What has been bought: the items ticked off the grocery list.
class HistoryView extends StatelessWidget {
  const HistoryView({super.key});

  @override
  Widget build(BuildContext context) {
    final groceries = context.watch<GroceryViewModel>();

    return AppScaffold(
      title: 'History',
      showFooter: true,
      body:
          groceries.isSignedIn
              ? SearchableListView<GroceryItem>(
                items: groceries.items.where((item) => item.isBought).toList(),
                searchText: (item) => item.name,
                searchHint: 'Search history',
                emptyMessage: groceries.isLoading ? null : 'Nothing bought yet',
                onRefresh: groceries.refresh,
                itemBuilder:
                    (context, item) => ProductCard(
                      name: item.name,
                      subtitle: 'Quantity: ${item.quantity}',
                    ),
              )
              : const Center(child: Text('Sign in to see your history')),
    );
  }
}
