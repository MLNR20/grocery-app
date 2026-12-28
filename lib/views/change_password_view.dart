import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../services/auth_service.dart';
import '../viewmodels/auth_viewmodel.dart';
import 'app_routes.dart';
import 'app_theme.dart';
import 'components/app_form.dart';
import 'forgot_password_view.dart';

/// Chooses a new password after the email was verified, then returns to the
/// sign-in screen.
class ChangePasswordView extends StatefulWidget {
  const ChangePasswordView({super.key, required this.reset});

  final VerifiedReset reset;

  /// The route's page. Without a verified reset, such as a typed web address,
  /// it asks for the verification instead.
  static Widget fromRoute(BuildContext context) {
    final reset = ModalRoute.of(context)?.settings.arguments;
    return reset is VerifiedReset
        ? ChangePasswordView(reset: reset)
        : const ForgotPasswordView();
  }

  @override
  State<ChangePasswordView> createState() => _ChangePasswordViewState();
}

class _ChangePasswordViewState extends State<ChangePasswordView> {
  bool _isBusy = false;
  String? _error;

  Future<void> _submit(Map<String, String> values) async {
    if (_isBusy) return;
    final auth = context.read<AuthViewModel>();
    final messenger = ScaffoldMessenger.of(context);
    setState(() {
      _isBusy = true;
      _error = null;
    });

    final error = await auth.resetPassword(widget.reset, values['password']!);
    if (!mounted) return;
    if (error != null) {
      setState(() {
        _isBusy = false;
        _error = error;
      });
      return;
    }
    messenger.showSnackBar(
      const SnackBar(
        content: Text('Password changed. Sign in with your new password'),
      ),
    );
    AppRoutes.open(context, AppRoutes.account);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Choose a new password')),
      body: SingleChildScrollView(
        padding: screenPadding,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Email verified: ${widget.reset.email}'),
            AppForm(
              fields: const [
                AppFormField(
                  name: 'password',
                  label: 'New password',
                  obscure: true,
                  validator: AppFormField.newPassword,
                ),
                AppFormField(
                  name: 'confirmPassword',
                  label: 'Confirm new password',
                  obscure: true,
                  matches: 'password',
                  validator: AppFormField.notEmpty,
                ),
              ],
              submitLabel: 'Change password',
              onSubmit: _submit,
              isBusy: _isBusy,
              error: _error,
              footer: TextButton(
                onPressed:
                    _isBusy
                        ? null
                        : () => AppRoutes.open(context, AppRoutes.account),
                child: const Text('Back to sign in'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
