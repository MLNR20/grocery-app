import 'package:flutter/foundation.dart';

import '../models/product.dart';
import '../services/product_service.dart';

/// State for the products screen.
class ProductViewModel extends ChangeNotifier {
  ProductViewModel(this._service);

  final ProductService _service;

  List<Product> _products = [];
  bool _isLoading = false;
  bool _isDisposed = false;
  String? _error;

  List<Product> get products => List.unmodifiable(_products);
  bool get isLoading => _isLoading;
  String? get error => _error;

  Future<void> load() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _products = await _service.fetchProducts();
    } catch (e) {
      _error = 'Could not load products. $e';
    }

    _isLoading = false;
    notifyListeners();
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
