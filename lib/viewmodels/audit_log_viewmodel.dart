import 'package:flutter/foundation.dart';

import '../models/audit_log.dart';
import '../services/audit_log_service.dart';

/// State for the audit log screen: the page shown and what was searched for.
class AuditLogViewModel extends ChangeNotifier {
  AuditLogViewModel(this._service);

  final AuditLogService _service;

  AuditLogPage? _result;
  String _search = '';
  int _page = 1;
  int _request = 0;
  bool _isLoading = false;
  bool _isDisposed = false;
  String? _error;

  List<AuditLog> get entries => List.unmodifiable(_result?.items ?? const []);
  String get search => _search;
  int get page => _page;
  int get totalPages => _result?.totalPages ?? 0;
  int get total => _result?.total ?? 0;
  bool get isLoading => _isLoading;
  String? get error => _error;

  /// Loads the current page again.
  Future<void> load() async {
    // Only the answer to the latest request is shown.
    final request = ++_request;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _service.fetchPage(page: _page, search: _search);
      if (request != _request) return;
      _result = result;
    } catch (e) {
      if (request != _request) return;
      // Entries from another page or search would be misleading.
      _result = null;
      _error = 'Could not load the audit log';
      debugPrint('Audit log request failed: $e');
    }

    _isLoading = false;
    notifyListeners();
  }

  /// Searches action, resource, record and IP, from the first page.
  Future<void> setSearch(String text) async {
    final search = text.trim();
    if (search == _search) return;
    _search = search;
    _page = 1;
    await load();
  }

  Future<void> showPage(int page) async {
    if (page < 1 || page > totalPages || page == _page) return;
    _page = page;
    await load();
  }

  @override
  void notifyListeners() {
    // Loading can finish after the screen is closed.
    if (!_isDisposed) super.notifyListeners();
  }

  @override
  void dispose() {
    _isDisposed = true;
    super.dispose();
  }
}
