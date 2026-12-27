import 'base_entity.dart';

/// Who made a logged request.
class AuditUser {
  AuditUser.fromJson(Map<String, dynamic> json)
    : firstName = json['firstName'] as String,
      lastName = json['lastName'] as String,
      email = json['email'] as String;

  final String firstName;
  final String lastName;
  final String email;

  String get fullName => '$firstName $lastName';
}

/// One request that changed something, or tried to. Mirrors AuditLog on the
/// server, which writes these; the app only reads them.
class AuditLog extends BaseEntity<int> {
  AuditLog.fromJson(super.json)
    : userId = json['userId'] as int?,
      user =
          json['user'] == null
              ? null
              : AuditUser.fromJson(json['user'] as Map<String, dynamic>),
      action = json['action'] as String,
      method = json['method'] as String,
      resource = json['resource'] as String,
      entityId = json['entityId'] as String?,
      path = json['path'] as String,
      statusCode = json['statusCode'] as int,
      fields = List.unmodifiable((json['fields'] as List).cast<String>()),
      ip = json['ip'] as String?,
      userAgent = json['userAgent'] as String?,
      durationMs = json['durationMs'] as int,
      super.fromJson();

  /// Both null when nobody was signed in.
  final int? userId;
  final AuditUser? user;

  /// Such as "create", "update", "delete" or "login".
  final String action;
  final String method;

  /// What was changed, such as "admin/groceries".
  final String resource;

  /// The id of the record the request named, if it named one.
  final String? entityId;
  final String path;
  final int statusCode;

  /// The names of the fields that were sent, never their values.
  final List<String> fields;
  final String? ip;
  final String? userAgent;
  final int durationMs;

  /// Refused or failed.
  bool get failed => statusCode >= 400;
}

/// One page of the log, newest first.
class AuditLogPage {
  AuditLogPage.fromJson(Map<String, dynamic> json)
    : items =
          (json['items'] as List)
              .map((item) => AuditLog.fromJson(item as Map<String, dynamic>))
              .toList(),
      page = json['page'] as int,
      total = json['total'] as int,
      totalPages = json['totalPages'] as int;

  final List<AuditLog> items;
  final int page;
  final int total;
  final int totalPages;
}
