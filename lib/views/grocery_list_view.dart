import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/grocery_item.dart';
import '../viewmodels/grocery_viewmodel.dart';
import 'app_routes.dart';
import 'components/app_scaffold.dart';
import 'components/searchable_list_view.dart';
import 'widgets/add_item_dialog.dart';
import 'widgets/grocery_tile.dart';

class GroceryListView extends StatelessWidget {
  const GroceryListView({super.key});

  Future<void> _addItem(BuildContext context) async {
    final viewModel = context.read<GroceryViewModel>();
    final result = await showDialog<NewItem>(
      context: context,
      builder: (_) => const AddItemDialog(),
    );
    if (result != null) {
      await viewModel.addItem(result.name, quantity: result.quantity);
    }
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<GroceryViewModel>();

    if (!viewModel.isSignedIn) {
      return AppScaffold(
        title: 'Grocery List',
        showFooter: true,
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Sign in to see your list'),
              const SizedBox(height: 12),
              FilledButton(
                onPressed:
                    () => AppRoutes.open(context, AppRoutes.account),
                child: const Text('Sign in'),
              ),
            ],
          ),
        ),
      );
    }

    return AppScaffold(
      title: 'Grocery List',
      showFooter: true,
      actions: [
        Tooltip(
          message: viewModel.isLive ? 'Live updates on' : 'Live updates off',
          child: Icon(viewModel.isLive ? Icons.sync : Icons.sync_disabled),
        ),
      ],
      body: Column(
        children: [
          if (viewModel.isLoading) const LinearProgressIndicator(),
          if (viewModel.error != null)
            MaterialBanner(
              content: Text(
                viewModel.error!,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
              ),
              actions: [
                TextButton(
                  onPressed: viewModel.refresh,
                  child: const Text('Retry'),
                ),
              ],
            ),
          Expanded(
            child: SearchableListView<GroceryItem>(
              items: viewModel.items,
              searchText: (item) => item.name,
              searchHint: 'Search your list',
              // "No items yet" would mislead while loading or after an error.
              emptyMessage:
                  viewModel.isLoading || viewModel.error != null
                      ? null
                      : 'No items yet',
              onRefresh: viewModel.refresh,
              itemBuilder:
                  (context, item) => GroceryTile(
                    key: ValueKey(item.id),
                    item: item,
                    onToggle: () => viewModel.toggleBought(item),
                    onDelete: () => viewModel.deleteItem(item),
                  ),
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _addItem(context),
        tooltip: 'Add item',
        child: const Icon(Icons.add),
      ),
    );
  }
}
