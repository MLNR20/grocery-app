import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'services/address_service.dart';
import 'services/audit_log_service.dart';
import 'services/auth_service.dart';
import 'services/grocery_hub_service.dart';
import 'services/grocery_service.dart';
import 'services/product_service.dart';
import 'viewmodels/address_viewmodel.dart';
import 'viewmodels/auth_viewmodel.dart';
import 'viewmodels/grocery_viewmodel.dart';
import 'views/account_view.dart';
import 'views/addresses_view.dart';
import 'views/app_routes.dart';
import 'views/app_theme.dart';
import 'views/audit_log_view.dart';
import 'views/change_password_view.dart';
import 'views/forgot_password_view.dart';
import 'views/history_view.dart';
import 'views/notifications_view.dart';
import 'views/products_view.dart';
import 'views/register_view.dart';
import 'views/settings_view.dart';
import 'views/startup_gate.dart';

void main() {
  // One instance, so every request shares the same tokens.
  final authService = AuthService();

  runApp(
    MultiProvider(
      providers: [
        Provider(
          create: (_) => ProductService(),
          dispose: (_, service) => service.dispose(),
        ),
        Provider(
          create: (_) => AuditLogService(authService),
          dispose: (_, service) => service.dispose(),
        ),
        ChangeNotifierProvider(
          lazy: false,
          create: (_) => AuthViewModel(authService)..restore(),
        ),
        // The grocery list follows whoever is signed in.
        ChangeNotifierProxyProvider<AuthViewModel, GroceryViewModel>(
          create:
              (_) => GroceryViewModel(
                GroceryService(authService),
                GroceryHubService(),
              ),
          update: (_, auth, groceries) => groceries!..setUser(auth.user?.id),
        ),
        ChangeNotifierProxyProvider<AuthViewModel, AddressViewModel>(
          create: (_) => AddressViewModel(AddressService(authService)),
          update: (_, auth, addresses) => addresses!..setUser(auth.user?.id),
        ),
      ],
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Grocery App',
      theme: appTheme,
      routes: {
        AppRoutes.home: (_) => const StartupGate(),
        AppRoutes.products: (_) => const ProductsView(),
        AppRoutes.addresses: (_) => const AddressesView(),
        AppRoutes.account: (_) => const AccountView(),
        AppRoutes.register: (_) => const RegisterView(),
        AppRoutes.forgotPassword: (_) => const ForgotPasswordView(),
        AppRoutes.changePassword: ChangePasswordView.fromRoute,
        AppRoutes.notifications: (_) => const NotificationsView(),
        AppRoutes.settings: (_) => const SettingsView(),
        AppRoutes.history: (_) => const HistoryView(),
        AppRoutes.auditLog: (_) => const AuditLogView(),
      },
    );
  }
}
