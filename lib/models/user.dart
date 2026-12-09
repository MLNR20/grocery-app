import 'base_entity.dart';
import 'role.dart';

class User extends BaseEntity<int> {
  User.fromJson(super.json)
    : firstName = json['firstName'] as String,
      lastName = json['lastName'] as String,
      email = json['email'] as String,
      role = Role.fromJson(json['role'] as Map<String, dynamic>),
      super.fromJson();

  final String firstName;
  final String lastName;
  final String email;
  final Role role;

  String get fullName => '$firstName $lastName';
}
