import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:latlong2/latlong.dart';

import '../models/address.dart';
import '../services/address_service.dart';

/// State and logic for the delivery address screens. No widgets in here.
class AddressViewModel extends ChangeNotifier {
  AddressViewModel(this._service);

  final AddressService _service;

  int? _userId;
  List<Address> _addresses = [];
  bool _isLoading = false;
  bool _isDisposed = false;
  String? _error;
  int _latestLoad = 0;

  bool get isSignedIn => _userId != null;
  List<Address> get addresses => List.unmodifiable(_addresses);
  bool get isLoading => _isLoading;
  String? get error => _error;

  /// Whose addresses to show. Null when signed out.
  void setUser(int? userId) {
    if (userId == _userId) return;
    _userId = userId;

    // Never show one user's addresses to another, including late responses.
    _latestLoad++;
    _addresses = [];
    _isLoading = false;
    _error = null;

    // This is called while widgets build, so notify them afterwards.
    scheduleMicrotask(() {
      notifyListeners();
      load();
    });
  }

  Future<void> load() async {
    if (!isSignedIn) return;
    final load = ++_latestLoad;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final addresses = await _service.fetchAddresses();
      if (load != _latestLoad) return;
      _addresses = addresses;
    } catch (e) {
      if (load != _latestLoad) return;
      _error = 'Could not load your addresses. $e';
    }

    _isLoading = false;
    notifyListeners();
  }

  /// Returns what went wrong, or null once the address is saved.
  Future<String?> save({
    int? id,
    required String label,
    required String address,
    LatLng? point,
  }) async {
    if (!isSignedIn) return 'Sign in to save addresses';
    try {
      await _service.saveAddress(
        id: id,
        label: label,
        address: address,
        point: point,
      );
    } catch (e) {
      return 'Could not save the address. $e';
    }
    await load();
    return null;
  }

  Future<void> delete(Address address) async {
    final owner = _userId;
    try {
      await _service.deleteAddress(address.id);
      await load();
    } catch (e) {
      if (owner != _userId) return;
      _error = 'Could not delete "${address.label}". $e';
      notifyListeners();
    }
  }

  /// Throws when the lookup service cannot be reached.
  Future<String?> lookup(LatLng point) => _service.lookup(point);

  @override
  void notifyListeners() {
    // Async work can finish after the screen is gone.
    if (!_isDisposed) super.notifyListeners();
  }

  @override
  void dispose() {
    _isDisposed = true;
    _service.dispose();
    super.dispose();
  }
}
