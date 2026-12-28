import 'package:flutter/foundation.dart';

/// Where the backend (admin/server) lives, and what the app expects of it.
///
/// Accounts: POST /api/auth/register, /login, /refresh, /logout; GET /me
///   Password reset: POST /api/auth/forgot-password, /verify-reset-token,
///   /reset-password
///
/// Products (no sign-in needed): GET /api/products
///
/// The signed-in user's groceries (needs a Bearer access token):
///   GET    /api/groceries        list of items
///   POST   /api/groceries        create an item
///   PUT    /api/groceries/{id}   update an item
///   DELETE /api/groceries/{id}   delete an item
///
/// The signed-in user's delivery addresses (needs a Bearer access token):
///   GET, POST /api/addresses; PUT, DELETE /api/addresses/{id}
///   GET /api/addresses/lookup?lat=&lng=   the address at a map pin
///
/// The audit log, for admins (read only):
///   GET /api/admin/audit-logs/page?page=&limit=&search=
///
/// Item: { "id": 1, "name": "Milk", "quantity": 2, "isBought": false }
///
/// Live updates would use a SignalR hub at /hubs/grocery that sends
/// "GroceriesChanged". The server does not provide one yet.
class ApiConfig {
  // How the app reaches your PC: a browser uses localhost.
  static const String _host = kIsWeb ? 'localhost' : '10.0.2.2';

  /// 10.0.2.2 is how the Android emulator reaches your PC. Override with:
  /// flutter run --dart-define=API_BASE_URL=http://192.168.1.10:5001
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://$_host:5001',
  );

  static const String authUrl = '$baseUrl/api/auth';
  static const String productsUrl = '$baseUrl/api/products';
  static const String groceriesUrl = '$baseUrl/api/groceries';
  static const String addressesUrl = '$baseUrl/api/addresses';
  static const String auditLogsUrl = '$baseUrl/api/admin/audit-logs';
  static const String groceryHubUrl = '$baseUrl/hubs/grocery';
}
