import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import 'app_routes.dart';
import 'components/app_scaffold.dart';

/// Where to change the account and what the app sends.
class SettingsView extends StatelessWidget {
  const SettingsView({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;

    return AppScaffold(
      title: 'Settings',
      showFooter: true,
      body: ListView(
        children: [
          ListTile(
            leading: const Icon(Icons.account_circle),
            title: const Text('Account'),
            subtitle: Text(user?.email ?? 'Not signed in'),
            onTap: () => AppRoutes.open(context, AppRoutes.account),
          ),
          ListTile(
            leading: const Icon(Icons.location_on),
            title: const Text('Delivery addresses'),
            onTap: () => AppRoutes.open(context, AppRoutes.addresses),
          ),
          ListTile(
            leading: const Icon(Icons.notifications),
            title: const Text('Notifications'),
            onTap: () => AppRoutes.open(context, AppRoutes.notifications),
          ),
        ],
      ),
    );
  }
}
