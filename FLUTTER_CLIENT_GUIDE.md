# Flutter Client - API Integration Guide

## Table of Contents

1. [Overview](#overview)
2. [Setup](#setup)
3. [API Client Implementation](#api-client-implementation)
4. [Data Models](#data-models)
5. [Usage Examples](#usage-examples)
6. [Error Handling](#error-handling)
7. [Best Practices](#best-practices)
8. [Complete Sample App](#complete-sample-app)

---

## Overview

This guide explains how to integrate the Public APIs Server with your Flutter app. The server provides:

- **API Discovery** - Browse thousands of public APIs
- **Search & Filter** - Find APIs by name, category, pricing, features
- **Recommendations** - Get personalized API suggestions
- **Real-time Status** - Check if APIs are working (response time, status codes)
- **Submit APIs** - Users can submit new APIs for review

### Server URL

```dart
const String BASE_URL = 'https://your-service-name.onrender.com';
// Or for local development:
// const String BASE_URL = 'http://localhost:3000';
```

### Authentication

All endpoints (except `/submit/stats` and `/health`) require an API token:

```dart
const String AUTH_TOKEN = 'your-secret-token-here';
```

---

## Setup

### 1. Add Dependencies

```yaml
# pubspec.yaml
dependencies:
  flutter:
    sdk: flutter
  http: ^1.1.0
  provider: ^6.0.0
  json_annotation: ^4.8.0

dev_dependencies:
  build_runner: ^2.4.0
  json_serializable: ^6.7.0
```

Run:

```bash
flutter pub get
```

### 2. Configure Constants

Create `lib/constants/api_constants.dart`:

```dart
class ApiConstants {
  static const String baseUrl = 'https://your-service-name.onrender.com';
  static const String authToken = 'your-secret-token-here';

  // Endpoints
  static const String health = '/health';
  static const String apis = '/APIs.json';
  static const String search = '/search';
  static const String recommend = '/recommend';
  static const String submit = '/submit';
  static const String submitStats = '/submit/stats';
}
```

---

## API Client Implementation

### 1. Create API Client Class

Create `lib/services/api_service.dart`:

```dart
import 'package:http/http.dart' as http;
import 'dart:convert';
import '../constants/api_constants.dart';

class ApiService {
  final String baseUrl = ApiConstants.baseUrl;
  final String token = ApiConstants.authToken;

  // Build headers with authentication
  Map<String, String> _getHeaders() {
    return {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };
  }

  // Build URL with query parameters
  String _buildUrl(String endpoint, Map<String, String>? params) {
    final uri = Uri.parse('$baseUrl$endpoint');
    if (params != null) {
      return uri.replace(
        queryParameters: {...params, 'token': token},
      ).toString();
    }
    return uri.toString();
  }

  // Generic GET request
  Future<Map<String, dynamic>> get(
    String endpoint, {
    Map<String, String>? params,
  }) async {
    try {
      final url = _buildUrl(endpoint, params);
      final response = await http.get(
        Uri.parse(url),
        headers: _getHeaders(),
      ).timeout(const Duration(seconds: 30));

      if (response.statusCode == 200) {
        return jsonDecode(response.body) as Map<String, dynamic>;
      } else if (response.statusCode == 401) {
        throw UnauthorizedException('Invalid or missing authentication token');
      } else if (response.statusCode == 404) {
        throw NotFoundException('Resource not found');
      } else {
        throw ServerException('Server error: ${response.statusCode}');
      }
    } on http.ClientException catch (e) {
      throw NetworkException('Network error: $e');
    }
  }

  // Generic POST request
  Future<Map<String, dynamic>> post(
    String endpoint, {
    required Map<String, dynamic> body,
    Map<String, String>? params,
  }) async {
    try {
      final url = _buildUrl(endpoint, params);
      final response = await http.post(
        Uri.parse(url),
        headers: _getHeaders(),
        body: jsonEncode(body),
      ).timeout(const Duration(seconds: 30));

      if (response.statusCode == 201 || response.statusCode == 200) {
        return jsonDecode(response.body) as Map<String, dynamic>;
      } else if (response.statusCode == 400) {
        throw ValidationException('Invalid request data');
      } else if (response.statusCode == 401) {
        throw UnauthorizedException('Invalid or missing authentication token');
      } else {
        throw ServerException('Server error: ${response.statusCode}');
      }
    } on http.ClientException catch (e) {
      throw NetworkException('Network error: $e');
    }
  }

  // Health Check
  Future<Map<String, dynamic>> getHealth() => get(ApiConstants.health);

  // Get APIs
  Future<Map<String, dynamic>> getApis({
    String file = 'categorized',
    String? folder,
  }) {
    final params = {
      'file': file,
      if (folder != null) 'folder': folder,
    };
    return get(ApiConstants.apis, params: params);
  }

  // Search APIs
  Future<Map<String, dynamic>> searchApis({
    String? query,
    String? pricing,
    String? auth,
    String? cors,
    String? https,
    String? apiType,
    String? category,
    String? alive,
    String? maxResponseTime,
    String sortBy = 'name',
    String sortOrder = 'asc',
    int page = 1,
    int limit = 20,
  }) {
    final params = {
      if (query != null) 'q': query,
      if (pricing != null) 'pricing': pricing,
      if (auth != null) 'auth': auth,
      if (cors != null) 'cors': cors,
      if (https != null) 'https': https,
      if (apiType != null) 'apiType': apiType,
      if (category != null) 'category': category,
      if (alive != null) 'alive': alive,
      if (maxResponseTime != null) 'maxResponseTime': maxResponseTime,
      'sortBy': sortBy,
      'sortOrder': sortOrder,
      'page': page.toString(),
      'limit': limit.toString(),
    };
    return get(ApiConstants.search, params: params);
  }

  // Get Recommendations
  Future<Map<String, dynamic>> getRecommendations({
    required String type, // 'best', 'similar', 'usecase'
    String? criteria, // for type='best'
    String? apiName, // for type='similar'
    String? useCase, // for type='usecase'
    int limit = 10,
  }) {
    final params = {
      'type': type,
      if (criteria != null) 'criteria': criteria,
      if (apiName != null) 'apiName': apiName,
      if (useCase != null) 'useCase': useCase,
      'limit': limit.toString(),
    };
    return get(ApiConstants.recommend, params: params);
  }

  // Get Submission Stats
  Future<Map<String, dynamic>> getSubmissionStats() => get(ApiConstants.submitStats);

  // Submit New API
  Future<Map<String, dynamic>> submitApi({
    required String name,
    required String link,
    required String description,
    required String category,
    String? auth,
    bool? https,
    String? cors,
    String? pricing,
    String? documentation,
    String? rateLimit,
    String? submitterEmail,
    String? submitterName,
    String? notes,
  }) {
    final body = {
      'name': name,
      'link': link,
      'description': description,
      'category': category,
      if (auth != null) 'auth': auth,
      if (https != null) 'https': https,
      if (cors != null) 'cors': cors,
      if (pricing != null) 'pricing': pricing,
      if (documentation != null) 'documentation': documentation,
      if (rateLimit != null) 'rateLimit': rateLimit,
      if (submitterEmail != null) 'submitterEmail': submitterEmail,
      if (submitterName != null) 'submitterName': submitterName,
      if (notes != null) 'notes': notes,
    };
    return post(ApiConstants.submit, body: body);
  }
}

// Custom Exceptions
class NetworkException implements Exception {
  final String message;
  NetworkException(this.message);
  @override
  String toString() => message;
}

class ServerException implements Exception {
  final String message;
  ServerException(this.message);
  @override
  String toString() => message;
}

class UnauthorizedException implements Exception {
  final String message;
  UnauthorizedException(this.message);
  @override
  String toString() => message;
}

class NotFoundException implements Exception {
  final String message;
  NotFoundException(this.message);
  @override
  String toString() => message;
}

class ValidationException implements Exception {
  final String message;
  ValidationException(this.message);
  @override
  String toString() => message;
}
```

---

## Data Models

### 1. API Model

Create `lib/models/api_model.dart`:

```dart
import 'package:json_annotation/json_annotation.dart';

part 'api_model.g.dart';

@JsonSerializable()
class ApiModel {
  final String name;
  final String description;
  final String auth;
  final String https;
  final String cors;
  final String link;
  final String category;
  final String apiType;
  final String pricing;
  final String rateLimit;
  final String documentation;
  final bool isAlive;
  final int responseTime;
  final int? statusCode;
  final String lastChecked;

  ApiModel({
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
    required this.isAlive,
    required this.responseTime,
    this.statusCode,
    required this.lastChecked,
  });

  // Check if HTTPS is supported
  bool get isHttpsSupported => https.toLowerCase() == 'true';

  // Check if CORS is enabled
  bool get isCorsEnabled => cors.toLowerCase() == 'yes';

  // Check if free
  bool get isFree => pricing.toLowerCase().contains('free');

  // Check if no auth required
  bool get isNoAuth => auth.toLowerCase() == 'none';

  // Format response time
  String get formattedResponseTime => '${responseTime}ms';

  // Status indicator
  String get statusIndicator {
    if (!isAlive) return 'Down';
    if (responseTime < 200) return 'Fast';
    if (responseTime < 500) return 'Normal';
    return 'Slow';
  }

  factory ApiModel.fromJson(Map<String, dynamic> json) => _$ApiModelFromJson(json);
  Map<String, dynamic> toJson() => _$ApiModelToJson(this);
}

@JsonSerializable()
class CategoryApis {
  final String title;
  final List<ApiModel> apis;

  CategoryApis({
    required this.title,
    required this.apis,
  });

  factory CategoryApis.fromJson(Map<String, dynamic> json) => _$CategoryApisFromJson(json);
  Map<String, dynamic> toJson() => _$CategoryApisToJson(this);
}
```

### 2. Search Result Model

Create `lib/models/search_result.dart`:

```dart
@JsonSerializable()
class SearchResult {
  final bool success;
  final String? query;
  final Map<String, dynamic>? filters;
  final Pagination pagination;
  final List<ApiModel> data;

  SearchResult({
    required this.success,
    this.query,
    this.filters,
    required this.pagination,
    required this.data,
  });

  factory SearchResult.fromJson(Map<String, dynamic> json) =>
      _$SearchResultFromJson(json);
  Map<String, dynamic> toJson() => _$SearchResultToJson(this);
}

@JsonSerializable()
class Pagination {
  final int page;
  final int limit;
  final int total;
  final int totalPages;
  final bool hasMore;

  Pagination({
    required this.page,
    required this.limit,
    required this.total,
    required this.totalPages,
    required this.hasMore,
  });

  factory Pagination.fromJson(Map<String, dynamic> json) =>
      _$PaginationFromJson(json);
  Map<String, dynamic> toJson() => _$PaginationToJson(this);
}
```

### 3. Recommendation Model

Create `lib/models/recommendation.dart`:

```dart
@JsonSerializable()
class RecommendationResult {
  final bool success;
  final String type;
  final String description;
  final int count;
  final List<ApiModel> data;

  RecommendationResult({
    required this.success,
    required this.type,
    required this.description,
    required this.count,
    required this.data,
  });

  factory RecommendationResult.fromJson(Map<String, dynamic> json) =>
      _$RecommendationResultFromJson(json);
  Map<String, dynamic> toJson() => _$RecommendationResultToJson(this);
}
```

Generate models:

```bash
flutter pub run build_runner build
```

---

## Usage Examples

### 1. Get All APIs (Categorized)

```dart
import 'package:provider/provider.dart';
import 'services/api_service.dart';
import 'models/api_model.dart';

class ApisScreen extends StatefulWidget {
  @override
  State<ApisScreen> createState() => _ApisScreenState();
}

class _ApisScreenState extends State<ApisScreen> {
  late Future<List<CategoryApis>> _apisFuture;

  @override
  void initState() {
    super.initState();
    _apisFuture = _fetchApis();
  }

  Future<List<CategoryApis>> _fetchApis() async {
    final apiService = ApiService();
    final response = await apiService.getApis(file: 'categorized');

    final categorizedList = (response['data'] as List)
        .map((json) => CategoryApis.fromJson(json))
        .toList();

    return categorizedList;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Public APIs')),
      body: FutureBuilder<List<CategoryApis>>(
        future: _apisFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(
              child: Text('Error: ${snapshot.error}'),
            );
          }

          final categories = snapshot.data ?? [];

          return ListView.builder(
            itemCount: categories.length,
            itemBuilder: (context, index) {
              final category = categories[index];
              return ExpansionTile(
                title: Text('${category.title} (${category.apis.length})'),
                children: [
                  ...category.apis.map((api) => ListTile(
                    title: Text(api.name),
                    subtitle: Text(api.description),
                    trailing: Chip(
                      label: Text(api.statusIndicator),
                      backgroundColor: api.isAlive ? Colors.green : Colors.red,
                    ),
                    onTap: () => _showApiDetails(api),
                  )),
                ],
              );
            },
          );
        },
      ),
    );
  }

  void _showApiDetails(ApiModel api) {
    showModalBottomSheet(
      context: context,
      builder: (context) => ApiDetailsSheet(api: api),
    );
  }
}
```

### 2. Search APIs

```dart
class SearchScreen extends StatefulWidget {
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _searchController = TextEditingController();
  final _apiService = ApiService();
  List<ApiModel> _results = [];
  bool _isLoading = false;
  String? _selectedCategory;
  String? _selectedPricing;

  void _searchApis() async {
    setState(() => _isLoading = true);

    try {
      final response = await _apiService.searchApis(
        query: _searchController.text.isNotEmpty ? _searchController.text : null,
        category: _selectedCategory,
        pricing: _selectedPricing,
        alive: 'true', // Only alive APIs
        limit: 50,
      );

      final searchResult = SearchResult.fromJson(response);
      setState(() => _results = searchResult.data);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error: $e')),
      );
    } finally {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Search APIs')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              children: [
                // Search field
                TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: 'Search APIs...',
                    prefixIcon: const Icon(Icons.search),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  onChanged: (_) => _searchApis(),
                ),
                const SizedBox(height: 12),
                // Filters
                Row(
                  children: [
                    Expanded(
                      child: DropdownButton<String?>(
                        value: _selectedPricing,
                        isExpanded: true,
                        hint: const Text('Pricing'),
                        items: [
                          const DropdownMenuItem(value: null, child: Text('All')),
                          const DropdownMenuItem(value: 'free', child: Text('Free')),
                          const DropdownMenuItem(value: 'freemium', child: Text('Freemium')),
                          const DropdownMenuItem(value: 'paid', child: Text('Paid')),
                        ],
                        onChanged: (value) => setState(() {
                          _selectedPricing = value;
                          _searchApis();
                        }),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          // Results
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _results.isEmpty
                    ? const Center(child: Text('No APIs found'))
                    : ListView.builder(
                        itemCount: _results.length,
                        itemBuilder: (context, index) {
                          final api = _results[index];
                          return ApiListTile(api: api);
                        },
                      ),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }
}
```

### 3. Get Recommendations

```dart
class RecommendationsScreen extends StatefulWidget {
  @override
  State<RecommendationsScreen> createState() => _RecommendationsScreenState();
}

class _RecommendationsScreenState extends State<RecommendationsScreen> {
  final _apiService = ApiService();
  List<ApiModel> _recommendations = [];
  bool _isLoading = false;
  String _selectedCategory = 'weather';

  @override
  void initState() {
    super.initState();
    _fetchRecommendations();
  }

  void _fetchRecommendations() async {
    setState(() => _isLoading = true);

    try {
      final response = await _apiService.getRecommendations(
        type: 'usecase',
        useCase: _selectedCategory,
        limit: 15,
      );

      final result = RecommendationResult.fromJson(response);
      setState(() => _recommendations = result.data);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error: $e')),
      );
    } finally {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Recommended APIs')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: SegmentedButton<String>(
              segments: const <ButtonSegment<String>>[
                ButtonSegment<String>(value: 'fastest', label: Text('Fastest')),
                ButtonSegment<String>(value: 'free', label: Text('Free')),
                ButtonSegment<String>(value: 'most-reliable', label: Text('Reliable')),
              ],
              selected: <String>{_selectedCategory},
              onSelectionChanged: (Set<String> newSelection) {
                setState(() {
                  _selectedCategory = newSelection.first;
                  _fetchRecommendations();
                });
              },
            ),
          ),
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : ListView.builder(
                    itemCount: _recommendations.length,
                    itemBuilder: (context, index) {
                      final api = _recommendations[index];
                      return ApiListTile(api: api);
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
```

### 4. Submit New API

```dart
class SubmitApiScreen extends StatefulWidget {
  @override
  State<SubmitApiScreen> createState() => _SubmitApiScreenState();
}

class _SubmitApiScreenState extends State<SubmitApiScreen> {
  final _formKey = GlobalKey<FormState>();
  final _apiService = ApiService();
  bool _isLoading = false;

  late TextEditingController _nameController;
  late TextEditingController _linkController;
  late TextEditingController _descriptionController;
  late TextEditingController _categoryController;
  late TextEditingController _authController;
  late TextEditingController _pricingController;
  late TextEditingController _docsController;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController();
    _linkController = TextEditingController();
    _descriptionController = TextEditingController();
    _categoryController = TextEditingController();
    _authController = TextEditingController();
    _pricingController = TextEditingController();
    _docsController = TextEditingController();
  }

  void _submitApi() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isLoading = true);

    try {
      final response = await _apiService.submitApi(
        name: _nameController.text,
        link: _linkController.text,
        description: _descriptionController.text,
        category: _categoryController.text,
        auth: _authController.text.isNotEmpty ? _authController.text : null,
        pricing: _pricingController.text.isNotEmpty ? _pricingController.text : null,
        documentation: _docsController.text.isNotEmpty ? _docsController.text : null,
        submitterEmail: 'user@example.com',
        submitterName: 'User Name',
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('API submitted! ID: ${response['submissionId']}'),
            backgroundColor: Colors.green,
          ),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Submit New API')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _nameController,
              decoration: const InputDecoration(
                labelText: 'API Name',
                hintText: 'e.g., OpenWeather',
                border: OutlineInputBorder(),
              ),
              validator: (value) =>
                  value?.isEmpty ?? true ? 'Name required' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _linkController,
              decoration: const InputDecoration(
                labelText: 'API URL',
                hintText: 'https://api.example.com',
                border: OutlineInputBorder(),
              ),
              validator: (value) {
                if (value?.isEmpty ?? true) return 'URL required';
                if (!value!.startsWith('http')) return 'Invalid URL';
                return null;
              },
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _descriptionController,
              decoration: const InputDecoration(
                labelText: 'Description',
                hintText: 'Describe what this API does',
                border: OutlineInputBorder(),
              ),
              minLines: 3,
              maxLines: 5,
              validator: (value) => (value?.length ?? 0) < 10
                  ? 'Minimum 10 characters'
                  : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _categoryController,
              decoration: const InputDecoration(
                labelText: 'Category',
                hintText: 'e.g., Weather, Finance, Maps',
                border: OutlineInputBorder(),
              ),
              validator: (value) =>
                  value?.isEmpty ?? true ? 'Category required' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _authController,
              decoration: const InputDecoration(
                labelText: 'Authentication (optional)',
                hintText: 'e.g., API Key, OAuth',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _pricingController,
              decoration: const InputDecoration(
                labelText: 'Pricing (optional)',
                hintText: 'e.g., Free, Freemium, Paid',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _docsController,
              decoration: const InputDecoration(
                labelText: 'Documentation Link (optional)',
                hintText: 'https://docs.example.com',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              onPressed: _isLoading ? null : _submitApi,
              icon: _isLoading
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.check),
              label: Text(_isLoading ? 'Submitting...' : 'Submit API'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  void dispose() {
    _nameController.dispose();
    _linkController.dispose();
    _descriptionController.dispose();
    _categoryController.dispose();
    _authController.dispose();
    _pricingController.dispose();
    _docsController.dispose();
    super.dispose();
  }
}
```

---

## Error Handling

### Global Error Handler

Create `lib/utils/error_handler.dart`:

```dart
class ErrorHandler {
  static String getErrorMessage(dynamic error) {
    if (error is NetworkException) {
      return 'Network error. Please check your connection.';
    } else if (error is ServerException) {
      return 'Server error. Please try again later.';
    } else if (error is UnauthorizedException) {
      return 'Authentication failed. Check your token.';
    } else if (error is NotFoundException) {
      return 'Resource not found.';
    } else if (error is ValidationException) {
      return 'Invalid request data.';
    } else {
      return 'An unexpected error occurred.';
    }
  }

  static void showErrorDialog(BuildContext context, dynamic error) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Error'),
        content: Text(getErrorMessage(error)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('OK'),
          ),
        ],
      ),
    );
  }
}
```

---

## Best Practices

### 1. Use Provider for State Management

```dart
class ApiProvider extends ChangeNotifier {
  final ApiService _apiService = ApiService();
  List<ApiModel> _apis = [];
  bool _isLoading = false;

  List<ApiModel> get apis => _apis;
  bool get isLoading => _isLoading;

  Future<void> fetchApis() async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await _apiService.getApis();
      final list = (response['data'] as List)
          .map((json) => ApiModel.fromJson(json))
          .toList();
      _apis = list;
    } catch (e) {
      print('Error: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}

// Usage
Consumer<ApiProvider>(
  builder: (context, provider, child) {
    return provider.isLoading
        ? const CircularProgressIndicator()
        : ListView.builder(
            itemCount: provider.apis.length,
            itemBuilder: (context, index) {
              final api = provider.apis[index];
              return ListTile(title: Text(api.name));
            },
          );
  },
)
```

### 2. Caching

```dart
class CachedApiService extends ApiService {
  final Map<String, dynamic> _cache = {};
  final Map<String, DateTime> _cacheTime = {};

  Future<Map<String, dynamic>> getCachedApis({
    Duration cacheDuration = const Duration(minutes: 5),
  }) async {
    const key = 'apis';

    if (_cache.containsKey(key)) {
      final lastFetch = _cacheTime[key];
      if (lastFetch != null &&
          DateTime.now().difference(lastFetch) < cacheDuration) {
        return _cache[key]!;
      }
    }

    final response = await getApis();
    _cache[key] = response;
    _cacheTime[key] = DateTime.now();

    return response;
  }
}
```

### 3. Pagination

```dart
class PaginatedSearchScreen extends StatefulWidget {
  @override
  State<PaginatedSearchScreen> createState() => _PaginatedSearchScreenState();
}

class _PaginatedSearchScreenState extends State<PaginatedSearchScreen> {
  final _apiService = ApiService();
  final _scrollController = ScrollController();
  List<ApiModel> _allApis = [];
  int _currentPage = 1;
  bool _isLoading = false;
  bool _hasMorePages = true;

  @override
  void initState() {
    super.initState();
    _fetchMore();
    _scrollController.addListener(_onScroll);
  }

  void _onScroll() {
    if (_scrollController.position.pixels ==
        _scrollController.position.maxScrollExtent) {
      if (_hasMorePages && !_isLoading) {
        _fetchMore();
      }
    }
  }

  void _fetchMore() async {
    setState(() => _isLoading = true);

    try {
      final response = await _apiService.searchApis(
        page: _currentPage,
        limit: 20,
      );

      final result = SearchResult.fromJson(response);
      setState(() {
        _allApis.addAll(result.data);
        _hasMorePages = result.pagination.hasMore;
        _currentPage++;
      });
    } finally {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      controller: _scrollController,
      itemCount: _allApis.length + (_isLoading ? 1 : 0),
      itemBuilder: (context, index) {
        if (index == _allApis.length) {
          return const Padding(
            padding: EdgeInsets.all(16),
            child: CircularProgressIndicator(),
          );
        }

        return ApiListTile(api: _allApis[index]);
      },
    );
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }
}
```

---

## Complete Sample App

### Main App Structure

```dart
// main.dart
void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => ApiProvider()),
      ],
      child: MaterialApp(
        title: 'Public APIs',
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: ColorScheme.fromSeed(seedColor: Colors.blue),
        ),
        home: const HomeScreen(),
      ),
    );
  }
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({Key? key}) : super(key: key);

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _selectedIndex = 0;

  final List<Widget> _screens = [
    const ApisScreen(),
    const SearchScreen(),
    const RecommendationsScreen(),
    const SubmitApiScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: _screens[_selectedIndex],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) =>
            setState(() => _selectedIndex = index),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.api),
            label: 'APIs',
          ),
          NavigationDestination(
            icon: Icon(Icons.search),
            label: 'Search',
          ),
          NavigationDestination(
            icon: Icon(Icons.star),
            label: 'Recommended',
          ),
          NavigationDestination(
            icon: Icon(Icons.add),
            label: 'Submit',
          ),
        ],
      ),
    );
  }
}
```

### Reusable Widget

```dart
// widgets/api_list_tile.dart
class ApiListTile extends StatelessWidget {
  final ApiModel api;
  final VoidCallback? onTap;

  const ApiListTile({
    Key? key,
    required this.api,
    this.onTap,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      child: ListTile(
        title: Text(api.name),
        subtitle: Text(api.description, maxLines: 2),
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Chip(
              label: Text(
                api.statusIndicator,
                style: const TextStyle(fontSize: 10),
              ),
              backgroundColor: api.isAlive ? Colors.green : Colors.red,
              labelStyle: const TextStyle(color: Colors.white),
            ),
            const SizedBox(height: 4),
            Text(
              api.formattedResponseTime,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ),
        onTap: onTap,
      ),
    );
  }
}
```

---

## Testing

```dart
// test/api_service_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:mockito/mockito.dart';

class MockHttpClient extends Mock implements http.Client {}

void main() {
  group('ApiService', () {
    late MockHttpClient mockHttpClient;
    late ApiService apiService;

    setUp(() {
      mockHttpClient = MockHttpClient();
      apiService = ApiService();
    });

    test('searchApis returns results on success', () async {
      const responseBody = '''
        {
          "success": true,
          "data": []
        }
      ''';

      when(mockHttpClient.get(any, headers: anyNamed('headers')))
          .thenAnswer((_) async => http.Response(responseBody, 200));

      final result = await apiService.searchApis(query: 'weather');

      expect(result['success'], true);
    });

    test('throws exception on network error', () async {
      when(mockHttpClient.get(any, headers: anyNamed('headers')))
          .thenThrow(Exception('Network error'));

      expect(
        () => apiService.searchApis(query: 'weather'),
        throwsException,
      );
    });
  });
}
```

---

## Troubleshooting

| Issue                 | Solution                                                 |
| --------------------- | -------------------------------------------------------- |
| 401 Unauthorized      | Check `AUTH_TOKEN` is set correctly in constants         |
| 404 Not Found         | Verify endpoint URL is correct, run `/scrape` first      |
| Timeout               | Increase timeout duration, check network connection      |
| Models not generating | Run `flutter pub run build_runner build`                 |
| CORS errors           | Server handles CORS, ensure you're using correct headers |

---

## Resources

- [Server API Documentation](./API_DOCUMENTATION.md)
- [Flutter HTTP Package](https://pub.dev/packages/http)
- [Provider State Management](https://pub.dev/packages/provider)
- [JSON Serializable](https://pub.dev/packages/json_serializable)

---

Last updated: December 8, 2025
