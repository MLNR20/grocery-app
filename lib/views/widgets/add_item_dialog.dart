import 'package:flutter/material.dart';

import '../components/app_form.dart';

typedef NewItem = ({String name, int quantity});

/// Asks for a name and quantity. Pops a [NewItem], or null when cancelled.
class AddItemDialog extends StatelessWidget {
  const AddItemDialog({super.key});

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Add item'),
      content: SingleChildScrollView(
        child: AppForm(
          fields: [
            const AppFormField(
              name: 'name',
              label: 'Name',
              validator: AppFormField.required,
            ),
            AppFormField(
              name: 'quantity',
              label: 'Quantity',
              initialValue: '1',
              keyboardType: TextInputType.number,
              validator: (value) {
                final quantity = int.tryParse(value ?? '');
                return quantity == null || quantity < 1
                    ? 'Enter 1 or more'
                    : null;
              },
            ),
          ],
          submitLabel: 'Add',
          onSubmit:
              (values) => Navigator.pop<NewItem>(context, (
                name: values['name']!.trim(),
                quantity: int.parse(values['quantity']!),
              )),
          footer: TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
        ),
      ),
    );
  }
}
