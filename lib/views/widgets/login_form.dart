import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../viewmodels/auth_viewmodel.dart';
import '../app_routes.dart';
import '../components/app_form.dart';

/// Sign-in form with a link to the register screen.
class LoginForm extends StatelessWidget {
  const LoginForm({super.key});

  Future<void> _openRegister(BuildContext context) async {
    final auth = context.read<AuthViewModel>()..clearError();
    await Navigator.pushNamed(context, AppRoutes.register);
    // Don't carry a sign-up error back to this form.
    auth.clearError();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();

    return SingleChildScrollView(
      child: AppForm(
        fields: [
          AppFormField(
            name: 'email',
            label: 'Email',
            keyboardType: TextInputType.emailAddress,
            validator: AppFormField.email,
          ),
          const AppFormField(
            name: 'password',
            label: 'Password',
            obscure: true,
            validator: AppFormField.required,
          ),
        ],
        submitLabel: 'Sign in',
        onSubmit:
            (values) => auth.login(values['email']!, values['password']!),
        isBusy: auth.isBusy,
        error: auth.error,
        footer: TextButton(
          onPressed: auth.isBusy ? null : () => _openRegister(context),
          child: const Text("Don't have an account? Sign up"),
        ),
      ),
    );
  }
}
