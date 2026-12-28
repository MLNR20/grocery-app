import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import 'app_routes.dart';
import 'app_theme.dart';
import 'components/app_form.dart';

/// Verifies the user's email: sends a reset link, then checks the link they
/// paste back. Only a link the server accepts leads on to the new password.
class ForgotPasswordView extends StatefulWidget {
  const ForgotPasswordView({super.key});

  @override
  State<ForgotPasswordView> createState() => _ForgotPasswordViewState();
}

class _ForgotPasswordViewState extends State<ForgotPasswordView> {
  bool _hasLink = false;
  String _email = '';
  bool _isBusy = false;
  String? _error;

  void _showStep({required bool hasLink}) {
    setState(() {
      _hasLink = hasLink;
      _error = null;
    });
  }

  Future<void> _send(Map<String, String> values) async {
    if (_isBusy) return;
    final auth = context.read<AuthViewModel>();
    final email = values['email']!.trim();
    setState(() {
      _isBusy = true;
      _error = null;
    });

    final error = await auth.sendPasswordResetVerification(email);
    if (!mounted) return;
    setState(() {
      _isBusy = false;
      _error = error;
      if (error == null) {
        _email = email;
        _hasLink = true;
      }
    });
  }

  Future<void> _verify(Map<String, String> values) async {
    if (_isBusy) return;
    final auth = context.read<AuthViewModel>();
    setState(() {
      _isBusy = true;
      _error = null;
    });

    final (:reset, :error) = await auth.verifyPasswordReset(values['link']!);
    if (!mounted) return;
    if (reset == null) {
      setState(() {
        _isBusy = false;
        _error = error;
      });
      return;
    }
    // Replaced, so Back from the next screen returns to sign-in.
    Navigator.pushReplacementNamed(
      context,
      AppRoutes.changePassword,
      arguments: reset,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Forgot password')),
      body: SingleChildScrollView(
        padding: screenPadding,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: _hasLink ? _verifyStep() : _sendStep(),
        ),
      ),
    );
  }

  List<Widget> _sendStep() {
    return [
      const Text("Enter your account's email and we'll send you a reset link."),
      AppForm(
        key: const ValueKey('sendStep'),
        fields: [
          AppFormField(
            name: 'email',
            label: 'Email',
            initialValue: _email,
            keyboardType: TextInputType.emailAddress,
            validator: AppFormField.email,
          ),
        ],
        submitLabel: 'Send verification email',
        onSubmit: _send,
        isBusy: _isBusy,
        error: _error,
        footer: TextButton(
          onPressed: _isBusy ? null : () => _showStep(hasLink: true),
          child: const Text('I already have a reset link'),
        ),
      ),
    ];
  }

  List<Widget> _verifyStep() {
    return [
      Text(
        _email.isEmpty
            ? 'Paste the reset link from your email to verify it.'
            : 'If $_email has an account, we sent it a reset link. '
                'Paste the link here to verify your email.',
      ),
      AppForm(
        key: const ValueKey('verifyStep'),
        fields: const [
          AppFormField(
            name: 'link',
            label: 'Reset link',
            keyboardType: TextInputType.url,
            validator: AppFormField.required,
          ),
        ],
        submitLabel: 'Verify',
        onSubmit: _verify,
        isBusy: _isBusy,
        error: _error,
        footer: TextButton(
          onPressed: _isBusy ? null : () => _showStep(hasLink: false),
          child: const Text('Send a new link'),
        ),
      ),
    ];
  }
}
