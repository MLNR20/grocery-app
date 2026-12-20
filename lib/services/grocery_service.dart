import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../models/grocery_item.dart';
import 'auth_service.dart';

/// HTTP calls for the signed-in user's grocery list.
class GroceryService {
  GroceryService(this._auth, {http.Client? client})
    : _client = client ?? http.Client();

  final AuthService _auth;
  final http.Client _client;

  static const _timeout = Duration(seconds: 15);

  Future<List<GroceryItem>> fetchItems() async {
    final response = await _send('GET', ApiConfig.groceriesUrl);
    final data = jsonDecode(response.body) as List<dynamic>;
    return data
        .map((json) => GroceryItem.fromJson(json as Map<String, dynamic>))
        .toList();
  }

  Future<void> addItem(String name, int quantity) async {
    // No id or owner: the server assigns both.
    await _send('POST', ApiConfig.groceriesUrl, {
      'name': name,
      'quantity': quantity,
      'isBought': false,
    });
  }

  Future<void> updateItem(GroceryItem item) async {
    await _send('PUT', '${ApiConfig.groceriesUrl}/${item.id}', item.toJson());
  }

  Future<void> deleteItem(int id) async {
    await _send('DELETE', '${ApiConfig.groceriesUrl}/$id');
  }

  void dispose() => _client.close();

  Future<http.Response> _send(
    String method,
    String url, [
    Map<String, dynamic>? body,
  ]) async {
    final response = await _auth.authorized((headers) async {
      // A request object can only be sent once, so build it each time.
      final request = http.Request(method, Uri.parse(url));
      request.headers.addAll(headers);
      if (body != null) {
        request.headers['Content-Type'] = 'application/json';
        request.body = jsonEncode(body);
      }
      return http.Response.fromStream(
        await _client.send(request),
      );
    }).timeout(_timeout);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw http.ClientException(_errorMessage(response), Uri.parse(url));
    }
    return response;
  }

  /// The server's own explanation when it sends one.
  String _errorMessage(http.Response response) {
    try {
      final body = jsonDecode(response.body);
      if (body is Map && body['error'] is String) return body['error'] as String;
    } on FormatException {
      // Not JSON, for example a proxy's error page.
    }
    return 'Server returned ${response.statusCode}';
  }
}
