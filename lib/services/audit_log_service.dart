import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import '../models/audit_log.dart';
import 'auth_service.dart';

/// Reads the audit log. Admins only, and nothing here can change it.
class AuditLogService {
  AuditLogService(this._auth, {http.Client? client})
    : _client = client ?? http.Client();

  final AuthService _auth;
  final http.Client _client;

  static const pageSize = 20;

  Future<AuditLogPage> fetchPage({int page = 1, String search = ''}) async {
    final url = Uri.parse('${ApiConfig.auditLogsUrl}/page').replace(
      queryParameters: {
        'page': '$page',
        'limit': '$pageSize',
        if (search.isNotEmpty) 'search': search,
      },
    );
    final response = await _auth
        .authorized((headers) => _client.get(url, headers: headers))
        .timeout(const Duration(seconds: 20));
    if (response.statusCode != 200) {
      throw http.ClientException('Server returned ${response.statusCode}', url);
    }
    return AuditLogPage.fromJson(
      jsonDecode(response.body) as Map<String, dynamic>,
    );
  }

  void dispose() => _client.close();
}
