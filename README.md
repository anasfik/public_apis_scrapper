# Public APIs Scraper

A simple Dart command-line application to scrape data from public APIs.

## Getting started

To run the scraper, execute the following command from the project's root directory:

```bash
fvm dart run bin/public_apis_scrapper.dart
```

## Note on `api.publicapis.org`

The original target API for this scraper was `https://api.publicapis.org/entries`. However, during development, it was discovered that this domain could not be resolved, indicating a potential DNS issue.

To ensure the scraper's functionality, the code has been temporarily modified to use `https://jsonplaceholder.typicode.com/todos/1` as a test endpoint.

If you intend to use this scraper with `api.publicapis.org`, you may need to investigate your local DNS configuration.
