import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import 'app_theme.dart';
import 'components/app_form.dart';

/// Chooses a new password with the link from a reset email. Returns to the
/// sign-in screen when it is changed.
class ResetPasswordView extends StatefulWidget {
  const ResetPasswordView({super.key});

  @override
  State<ResetPasswordView> createState() => _ResetPasswordViewState();
}

class _ResetPasswordViewState extends State<ResetPasswordView> {
  bool _isBusy = false;
  String? _error;

  Future<void> _submit(Map<String, String> values) async {
    final auth = context.read<AuthViewModel>();
    final messenger = ScaffoldMessenger.of(context);
    final navigator = Navigator.of(context);

    setState(() {
      _isBusy = true;
      _error = null;
    });
    final error = await auth.resetPassword(
      values['link']!,
      values['password']!,
    );
    if (!mounted) return;

    if (error == null) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text('Password changed. Sign in with your new password'),
        ),
      );
      navigator.pop();
    } else {
      setState(() {
        _isBusy = false;
        _error = error;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Choose a new password')),
      body: SingleChildScrollView(
        padding: screenPadding,
        child: AppForm(
          fields: const [
            AppFormField(
              name: 'link',
              label: 'Reset link or code',
              keyboardType: TextInputType.url,
              validator: AppFormField.required,
            ),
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
              validator: AppFormField.required,
            ),
          ],
          submitLabel: 'Change password',
          onSubmit: _submit,
          isBusy: _isBusy,
          error: _error,
          footer: TextButton(
            onPressed: _isBusy ? null : () => Navigator.pop(context),
            child: const Text('Back to sign in'),
          ),
        ),
      ),
    );
  }
}
