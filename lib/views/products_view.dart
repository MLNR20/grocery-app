import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/product.dart';
import '../services/product_service.dart';
import '../viewmodels/grocery_viewmodel.dart';
import '../viewmodels/product_viewmodel.dart';
import 'app_routes.dart';
import 'components/app_scaffold.dart';
import 'components/product_card.dart';

/// All products, each of which can be added to the grocery list.
class ProductsView extends StatelessWidget {
  const ProductsView({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create:
          (context) =>
              ProductViewModel(context.read<ProductService>())..load(),
      child: const AppScaffold(title: 'Products', body: _ProductList()),
    );
  }
}

class _ProductList extends StatelessWidget {
  const _ProductList();

  Future<void> _addToList(BuildContext context, Product product) async {
    final groceries = context.read<GroceryViewModel>();
    final messenger = ScaffoldMessenger.of(context);

    void show(String message, {SnackBarAction? action}) {
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(message), action: action));
    }

    if (!groceries.isSignedIn) {
      show(
        'Sign in to add items',
        action: SnackBarAction(
          label: 'Sign in',
          onPressed: () {
            if (context.mounted) AppRoutes.open(context, AppRoutes.account);
          },
        ),
      );
      return;
    }

    final added = await groceries.addItem(product.name);
    show(
      added
          ? '${product.name} added to your list'
          : 'Could not add ${product.name}',
    );
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<ProductViewModel>();

    if (viewModel.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (viewModel.error != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(viewModel.error!),
            TextButton(onPressed: viewModel.load, child: const Text('Retry')),
          ],
        ),
      );
    }

    if (viewModel.products.isEmpty) {
      return const Center(child: Text('No products yet'));
    }

    return ListView.builder(
      itemCount: viewModel.products.length,
      itemBuilder: (context, index) {
        final product = viewModel.products[index];
        return ProductCard(
          key: ValueKey(product.id),
          name: product.name,
          subtitle: '${product.category} · ${product.unit}',
          trailing: IconButton(
            tooltip: 'Add ${product.name} to list',
            icon: const Icon(Icons.add_shopping_cart),
            onPressed: () => _addToList(context, product),
          ),
        );
      },
    );
  }
}
