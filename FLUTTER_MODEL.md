# Updated Dart Model for Flutter App

Use this updated model to handle the enriched API data:

```dart
import 'dart:convert';

List<CategoryApis> categoriesApisFromJson(String str) =>
    List<CategoryApis>.from(
      json.decode(str).map(
            (x) => CategoryApis.fromJson(x),
          ),
    );

String categoriesApisToJson(List<CategoryApis> data) => json.encode(
      List<dynamic>.from(
        data.map(
          (x) => x.toJson(),
        ),
      ),
    );

class CategoryApis {
  String title;
  List<Api> apis;
  
  CategoryApis({
    required this.title,
    required this.apis,
  });

  factory CategoryApis.fromJson(Map<String, dynamic> json) => CategoryApis(
        title: json["title"],
        apis: List<Api>.from(json["apis"].map((x) => Api.fromJson(x))),
      );

  Map<String, dynamic> toJson() => {
        "title": title,
        "apis": List<dynamic>.from(apis.map((x) => x.toJson())),
      };
}

class Api {
  String name;
  String description;
  String auth;
  String https;
  String cors;
  String link;
  String category;
  String apiType;
  String pricing;
  String rateLimit;
  String documentation;

  Api({
    required this.name,
    required this.description,
    required this.auth,
    required this.https,
    required this.cors,
    required this.link,
    required this.category,
    required this.apiType,
    required this.pricing,
    required this.rateLimit,
    required this.documentation,
  });

  factory Api.fromJson(Map<String, dynamic> json) => Api(
        name: json["name"] ?? "Unknown",
        description: json["description"] ?? "",
        auth: json["auth"] ?? "None",
        https: json["https"] ?? "false",
        cors: json["cors"] ?? "Unknown",
        link: json["link"] ?? "",
        category: json["category"] ?? "Uncategorized",
        apiType: json["apiType"] ?? "REST",
        pricing: json["pricing"] ?? "Unknown",
        rateLimit: json["rateLimit"] ?? "Unknown",
        documentation: json["documentation"] ?? "",
      );

  Map<String, dynamic> toJson() => {
        "name": name,
        "description": description,
        "auth": auth,
        "https": https,
        "cors": cors,
        "link": link,
        "category": category,
        "apiType": apiType,
        "pricing": pricing,
        "rateLimit": rateLimit,
        "documentation": documentation,
      };
}
```

## New Fields Added

- **apiType**: Type of API (REST, GraphQL, SOAP, RPC, Webhook)
- **pricing**: Pricing model (Free, Freemium, Paid, Unknown)
- **rateLimit**: Rate limiting information
- **documentation**: Link to API documentation
- **category**: API category (now included in each API object)

## Endpoint Examples

**Get latest categorized APIs with enriched data:**
```
GET /APIs.json?token=secret123
```

**Get uncategorized raw data:**
```
GET /APIs.json?token=secret123&file=uncategorized
```

**Get specific export folder:**
```
GET /APIs.json?token=secret123&folder=2025-12-08T15-30-45.123456
```
