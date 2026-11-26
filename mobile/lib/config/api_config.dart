import 'package:shared_preferences/shared_preferences.dart';

class ApiConfig {
  static const String _prefKey = 'episode_api_base_url';
  static const String _compileTimeUrl = String.fromEnvironment('API_URL');

  static String _baseUrl = _defaultBaseUrl();

  static String _defaultBaseUrl() {
    if (_compileTimeUrl.isNotEmpty) return _compileTimeUrl;
    return 'https://footballstorybackend.fanya.tech';
  }

  static String get baseUrl => _baseUrl;

  static Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_prefKey);
    if (saved != null && saved.trim().isNotEmpty) {
      _baseUrl = saved.trim().replaceAll(RegExp(r'/$'), '');
    }
  }

  static Future<void> setBaseUrl(String url) async {
    final clean = url.trim().replaceAll(RegExp(r'/$'), '');
    if (clean.isEmpty) return;
    _baseUrl = clean;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_prefKey, clean);
  }

  static String resolveAsset(String? path) {
    if (path == null || path.isEmpty) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return '$_baseUrl${path.startsWith('/') ? '' : '/'}$path';
  }
}
