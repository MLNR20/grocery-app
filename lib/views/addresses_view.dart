import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/address.dart';
import '../viewmodels/address_viewmodel.dart';
import 'address_form_view.dart';
import 'app_routes.dart';
import 'components/app_scaffold.dart';

class AddressesView extends StatelessWidget {
  const AddressesView({super.key});

  static const _title = 'Delivery Addresses';

  void _openForm(BuildContext context, [Address? existing]) {
    Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => AddressFormView(existing: existing),
      ),
    );
  }

  Future<void> _delete(BuildContext context, Address address) async {
    final viewModel = context.read<AddressViewModel>();
    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            title: Text('Delete "${address.label}"?'),
            content: Text(address.address),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Cancel'),
              ),
              TextButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Delete'),
              ),
            ],
          ),
    );
    if (confirmed == true) await viewModel.delete(address);
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<AddressViewModel>();

    if (!viewModel.isSignedIn) {
      return AppScaffold(
        title: _title,
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Sign in to save addresses'),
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
      title: _title,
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
                  onPressed: viewModel.load,
                  child: const Text('Retry'),
                ),
              ],
            ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: viewModel.load,
              child: _buildList(context, viewModel),
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _openForm(context),
        tooltip: 'Add address',
        child: const Icon(Icons.add_location_alt),
      ),
    );
  }

  Widget _buildList(BuildContext context, AddressViewModel viewModel) {
    final addresses = viewModel.addresses;

    return ListView(
      // Always scrollable, so pull-to-refresh works on a short list.
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        if (addresses.isEmpty &&
            !viewModel.isLoading &&
            viewModel.error == null)
          const Padding(
            padding: EdgeInsets.all(32),
            child: Center(child: Text('No addresses yet')),
          ),
        for (final address in addresses)
          Card(
            key: ValueKey(address.id),
            child: ListTile(
              leading: Icon(
                address.point == null
                    ? Icons.location_off
                    : Icons.location_on,
              ),
              title: Text(address.label),
              subtitle: Text(address.address),
              onTap: () => _openForm(context, address),
              trailing: IconButton(
                icon: const Icon(Icons.delete_outline),
                tooltip: 'Delete ${address.label}',
                onPressed: () => _delete(context, address),
              ),
            ),
          ),
      ],
    );
  }
}
