import 'dart:async';

import 'package:flutter/foundation.dart';

import '../models/grocery_item.dart';
import '../services/grocery_hub_service.dart';
import '../services/grocery_service.dart';

/// State and logic for the grocery list screen. No widgets in here.
class GroceryViewModel extends ChangeNotifier {
  GroceryViewModel(this._service, this._hub) {
    _changesSub = _hub.changes.listen((_) => loadItems());
    _statusSub = _hub.status.listen((connected) {
      _isLive = connected;
      notifyListeners();
    });
  }

  final GroceryService _service;
  final GroceryHubService _hub;
  late final StreamSubscription<void> _changesSub;
  late final StreamSubscription<bool> _statusSub;

  int? _userId;
  List<GroceryItem> _items = [];
  bool _isLoading = false;
  bool _isLive = false;
  bool _isDisposed = false;
  String? _error;
  int _latestLoad = 0;

  bool get isSignedIn => _userId != null;
  List<GroceryItem> get items => List.unmodifiable(_items);
  bool get isLoading => _isLoading;
  bool get isLive => _isLive;
  String? get error => _error;

  /// Whose list to show. Null when signed out.
  void setUser(int? userId) {
    if (userId == _userId) return;
    _userId = userId;

    // Never show one user's items to another, including late responses.
    _latestLoad++;
    _items = [];
    _isLoading = false;
    _error = null;

    // This is called while widgets build, so notify them afterwards.
    scheduleMicrotask(() {
      notifyListeners();
      refresh();
    });
  }

  /// Loads the list and connects live updates. Also used to retry.
  Future<void> refresh() async {
    if (!isSignedIn) return;
    await Future.wait([loadItems(), _connectHub()]);
  }

  Future<void> loadItems() async {
    if (!isSignedIn) return;
    final load = ++_latestLoad;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final items = await _service.fetchItems();
      // A newer load or another user came along, so this result is stale.
      if (load != _latestLoad) return;
      _items = items;
    } catch (e) {
      if (load != _latestLoad) return;
      _error = 'Could not load the list. $e';
    }

    _isLoading = false;
    notifyListeners();
  }

  /// Returns whether the item was saved.
  Future<bool> addItem(String name, {int quantity = 1}) async {
    final trimmed = name.trim();
    if (trimmed.isEmpty || !isSignedIn) return false;
    final owner = _userId;

    try {
      await _service.addItem(trimmed, quantity);
      await loadItems();
      return true;
    } catch (e) {
      if (owner == _userId) _showError('Could not add "$trimmed". $e');
      return false;
    }
  }

  Future<void> toggleBought(GroceryItem item) async {
    final owner = _userId;
    try {
      await _service.updateItem(item.copyWith(isBought: !item.isBought));
      await loadItems();
    } catch (e) {
      if (owner == _userId) _showError('Could not update "${item.name}". $e');
    }
  }

  Future<void> deleteItem(GroceryItem item) async {
    final index = _items.indexWhere((i) => i.id == item.id);
    if (index == -1) return;
    final owner = _userId;

    // Remove right away: a swiped-away row must leave the list immediately.
    _items = [..._items]..removeAt(index);
    notifyListeners();

    try {
      await _service.deleteItem(item.id);
      await loadItems();
    } catch (e) {
      if (owner != _userId) return;
      if (!_items.any((i) => i.id == item.id)) {
        _items = [..._items]..insert(index.clamp(0, _items.length), item);
      }
      _showError('Could not delete "${item.name}". $e');
    }
  }

  Future<void> _connectHub() async {
    try {
      await _hub.connect();
    } catch (e) {
      // The list still works over HTTP. isLive stays false.
      debugPrint('SignalR connection failed: $e');
    }
  }

  void _showError(String message) {
    _error = message;
    notifyListeners();
  }

  @override
  void notifyListeners() {
    // Async work can finish after the screen is gone.
    if (!_isDisposed) super.notifyListeners();
  }

  @override
  void dispose() {
    _isDisposed = true;
    _changesSub.cancel();
    _statusSub.cancel();
    _hub.dispose();
    _service.dispose();
    super.dispose();
  }
}
