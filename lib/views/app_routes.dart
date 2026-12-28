import 'package:flutter/material.dart';

class AppRoutes {
  static const home = '/';
  static const products = '/products';
  static const addresses = '/addresses';
  static const account = '/account';
  static const register = '/register';
  static const forgotPassword = '/forgot-password';
  static const changePassword = '/change-password';
  static const notifications = '/notifications';
  static const settings = '/settings';
  static const history = '/history';
  static const auditLog = '/audit-log';

  /// Opens a top-level screen. Back always returns to the home screen.
  static void open(BuildContext context, String route) {
    if (ModalRoute.of(context)?.settings.name == route) return;
    if (route == home) {
      Navigator.popUntil(context, (r) => r.isFirst);
    } else {
      Navigator.pushNamedAndRemoveUntil(context, route, (r) => r.isFirst);
    }
  }
}
