import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';

import '../config/api_config.dart';
import '../models/address.dart';
import 'auth_service.dart';

/// HTTP calls for the signed-in user's delivery addresses.
class AddressService {
  AddressService(this._auth, {http.Client? client})
    : _client = client ?? http.Client();

  final AuthService _auth;
  final http.Client _client;

  static const _timeout = Duration(seconds: 20);

  Future<List<Address>> fetchAddresses() async {
    final response = await _send('GET', ApiConfig.addressesUrl);
    final data = jsonDecode(response.body) as List<dynamic>;
    return data
        .map((json) => Address.fromJson(json as Map<String, dynamic>))
        .toList();
  }

  /// Creates an address, or updates the one with [id].
  Future<void> saveAddress({
    int? id,
    required String label,
    required String address,
    LatLng? point,
  }) async {
    await _send(
      id == null ? 'POST' : 'PUT',
      id == null ? ApiConfig.addressesUrl : '${ApiConfig.addressesUrl}/$id',
      {
        'label': label,
        'address': address,
        'latitude': point?.latitude,
        'longitude': point?.longitude,
      },
    );
  }

  Future<void> deleteAddress(int id) async {
    await _send('DELETE', '${ApiConfig.addressesUrl}/$id');
  }

  /// The street address at a map point, or null when there is none.
  Future<String?> lookup(LatLng point) async {
    final url = Uri.parse('${ApiConfig.addressesUrl}/lookup').replace(
      queryParameters: {
        'lat': '${point.latitude}',
        'lng': '${point.longitude}',
      },
    );
    final response = await _send('GET', '$url');
    return (jsonDecode(response.body) as Map<String, dynamic>)['address']
        as String?;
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
      return http.Response.fromStream(await _client.send(request));
    }).timeout(_timeout);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw http.ClientException(
        'Server returned ${response.statusCode}',
        Uri.parse(url),
      );
    }
    return response;
  }
}
