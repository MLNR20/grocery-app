import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../viewmodels/auth_viewmodel.dart';
import '../app_routes.dart';
import '../app_theme.dart';
import 'app_navbar.dart';
import 'app_sidebar.dart';

/// Page layout shared by every screen: navbar, sidebar and body.
class AppScaffold extends StatelessWidget {
  const AppScaffold({
    super.key,
    required this.title,
    required this.body,
    this.actions = const [],
    this.floatingActionButton,
  });

  final String title;
  final Widget body;
  final List<Widget> actions;
  final Widget? floatingActionButton;

  static const _menu = [
    SidebarItem(
      label: 'Grocery List',
      icon: Icons.shopping_cart,
      route: AppRoutes.home,
    ),
    SidebarItem(
      label: 'Products',
      icon: Icons.storefront,
      route: AppRoutes.products,
    ),
    SidebarItem(
      label: 'Delivery Addresses',
      icon: Icons.location_on,
      route: AppRoutes.addresses,
    ),
    SidebarItem(
      label: 'Notifications',
      icon: Icons.notifications,
      route: AppRoutes.notifications,
    ),
    SidebarItem(
      label: 'Account',
      icon: Icons.account_circle,
      route: AppRoutes.account,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;

    return Scaffold(
      appBar: AppNavbar(
        title: title,
        actions: actions,
        onNotifications:
            () => AppRoutes.open(context, AppRoutes.notifications),
        onProfile: () => AppRoutes.open(context, AppRoutes.account),
      ),
      drawer: AppSidebar(
        title: user?.fullName ?? 'Grocery App',
        subtitle: user?.email ?? 'Not signed in',
        items: _menu,
        selectedRoute: ModalRoute.of(context)?.settings.name,
        onSelected: (route) => AppRoutes.open(context, route),
      ),
      body: Padding(padding: screenPadding, child: body),
      floatingActionButton: floatingActionButton,
    );
  }
}
