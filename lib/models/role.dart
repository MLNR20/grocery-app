import 'base_entity.dart';

class Role extends BaseEntity<String> {
  Role.fromJson(super.json) : name = json['name'] as String, super.fromJson();

  final String name;

  bool get isAdmin => name == 'admin';
}
