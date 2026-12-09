import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../viewmodels/auth_viewmodel.dart';
import 'app_theme.dart';
import 'components/app_form.dart';

/// Creates a new account, then returns to the previous screen signed in.
class RegisterView extends StatelessWidget {
  const RegisterView({super.key});

  Future<void> _signUp(
    BuildContext context,
    Map<String, String> values,
  ) async {
    final auth = context.read<AuthViewModel>();
    await auth.register(
      firstName: values['firstName']!,
      lastName: values['lastName']!,
      email: values['email']!,
      password: values['password']!,
    );
    if (context.mounted && auth.user != null) Navigator.pop(context);
  }

  static String? _newPassword(String? value) {
    final password = value ?? '';
    return password.length < 8 || utf8.encode(password).length > 72
        ? 'Use 8 to 72 characters'
        : null;
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();

    return Scaffold(
      appBar: AppBar(title: const Text('Create account')),
      body: SingleChildScrollView(
        padding: screenPadding,
        child: AppForm(
          fields: [
            const AppFormField(
              name: 'firstName',
              label: 'First name',
              validator: AppFormField.required,
            ),
            const AppFormField(
              name: 'lastName',
              label: 'Last name',
              validator: AppFormField.required,
            ),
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
              validator: _newPassword,
            ),
            const AppFormField(
              name: 'confirmPassword',
              label: 'Confirm password',
              obscure: true,
              matches: 'password',
              validator: AppFormField.required,
            ),
          ],
          submitLabel: 'Sign up',
          onSubmit: (values) => _signUp(context, values),
          isBusy: auth.isBusy,
          error: auth.error,
          footer: TextButton(
            onPressed: auth.isBusy ? null : () => Navigator.pop(context),
            child: const Text('I already have an account'),
          ),
        ),
      ),
    );
  }
}
