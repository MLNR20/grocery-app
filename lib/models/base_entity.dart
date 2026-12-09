/// Fields every account record has. Mirrors BaseEntity on the server.
/// [Id] is int, or String for a GUID.
abstract class BaseEntity<Id> {
  BaseEntity.fromJson(Map<String, dynamic> json)
    : id = json['id'] as Id,
      dateCreated = DateTime.parse(json['dateCreated'] as String),
      dateUpdated = DateTime.parse(json['dateUpdated'] as String),
      isActive = json['isActive'] as bool;

  final Id id;
  final DateTime dateCreated;
  final DateTime dateUpdated;
  final bool isActive;
}
