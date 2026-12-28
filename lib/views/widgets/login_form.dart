import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../viewmodels/auth_viewmodel.dart';
import '../app_routes.dart';
import '../components/app_form.dart';

/// Sign-in form with links to the forgot password and register screens.
class LoginForm extends StatelessWidget {
  const LoginForm({super.key});

  Future<void> _open(BuildContext context, String route) async {
    final auth = context.read<AuthViewModel>()..clearError();
    await Navigator.pushNamed(context, route);
    // Don't carry an error from that screen back to this form.
    auth.clearError();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();

    return SingleChildScrollView(
      child: AppForm(
        fields: const [
          AppFormField(
            name: 'username',
            label: 'Username',
            helperText: 'The email you signed up with',
            keyboardType: TextInputType.emailAddress,
            validator: AppFormField.required,
          ),
          AppFormField(
            name: 'password',
            label: 'Password',
            obscure: true,
            validator: AppFormField.notEmpty,
          ),
        ],
        submitLabel: 'Sign in',
        onSubmit:
            (values) => auth.login(values['username']!, values['password']!),
        isBusy: auth.isBusy,
        error: auth.error,
        footer: Column(
          children: [
            TextButton(
              onPressed:
                  auth.isBusy
                      ? null
                      : () => _open(context, AppRoutes.forgotPassword),
              child: const Text('Forgot password?'),
            ),
            TextButton(
              onPressed:
                  auth.isBusy ? null : () => _open(context, AppRoutes.register),
              child: const Text("Don't have an account? Sign up"),
            ),
          ],
        ),
      ),
    );
  }
}
