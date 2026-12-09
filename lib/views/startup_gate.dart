import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import 'grocery_list_view.dart';
import 'splash_view.dart';

/// The first screen: the splash until the saved sign-in has been checked,
/// then the grocery list.
class StartupGate extends StatefulWidget {
  const StartupGate({super.key});

  /// Long enough that the splash doesn't just flicker.
  static const minimumSplash = Duration(milliseconds: 1500);

  @override
  State<StartupGate> createState() => _StartupGateState();
}

class _StartupGateState extends State<StartupGate> {
  late final Timer _timer;
  bool _waited = false;

  @override
  void initState() {
    super.initState();
    _timer = Timer(
      StartupGate.minimumSplash,
      () => setState(() => _waited = true),
    );
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isRestoring = context.select<AuthViewModel, bool>(
      (auth) => auth.isRestoring,
    );

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 300),
      child:
          _waited && !isRestoring
              ? const GroceryListView()
              : const SplashView(),
    );
  }
}
