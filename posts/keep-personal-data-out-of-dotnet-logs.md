---
title: "Keep Personal Data Out of .NET Logs: Redaction with [LoggerMessage] and Serilog"
seo_title: "Keep Personal Data Out of .NET Logs: Redaction and Serilog"
subtitle: "How an email address gets into your logs through templates, exception messages and whole objects, and how to stop it in ASP.NET Core with data classification, EnableRedaction, a Serilog setup that survives it, and a test that fails when personal data leaks."
date: "Dec 07 2026"
category: ".NET"
readTime: "Read Time: 15 minutes"
meta_description: "Keep personal data out of .NET logs: data classification, EnableRedaction with Serilog, [LogProperties], and a test that fails when an email leaks."
faq:
  - q: "How do I keep personal data out of logs in ASP.NET Core?"
    a: >-
      Log through [LoggerMessage] methods, mark personal data parameters with a DataClassificationAttribute such as
      [PersonalData], call EnableRedaction() on the logging builder and register a redactor for that classification
      with AddRedaction(). The value is replaced before it reaches any logging provider. Keep personal data out of
      exception messages too, because exceptions are not redacted.
  - q: "Why does Serilog stop working after I call EnableRedaction()?"
    a: >-
      EnableRedaction() and AddSerilog() on the service collection both replace the logger factory, and the last one
      wins without an error. Call builder.Logging.ClearProviders(), then builder.Logging.AddSerilog(), then
      builder.Logging.EnableRedaction(), so Serilog runs as a provider behind the redacting logger.
  - q: "Does .NET redaction remove personal data from exception messages?"
    a: >-
      No. Redaction applies to classified parameters and properties of [LoggerMessage] methods. An exception is passed
      to the sinks as it is, so an email in exception.Message is written to the log in full. Don't put personal data in
      exception messages.
  - q: "What is the LOGGEN035 warning?"
    a: >-
      LOGGEN035 means a [LoggerMessage] parameter is a type that has a classified property, and the whole object is
      logged without [LogProperties]. The source generator doesn't generate the method, so the build fails. Add
      [LogProperties] to log the properties one by one with redaction, or log only the fields you need.
  - q: "Is the default .NET redactor enough?"
    a: >-
      The fallback redactor is ErasingRedactor, which replaces the value with an empty string. It works, but in the
      log you can't tell a removed value from an empty one. A custom Redactor that writes a fixed mask like [redacted]
      is about ten lines of code.
  - q: "Does Serilog request logging redact personal data?"
    a: >-
      No. UseSerilogRequestLogging() writes to Serilog directly, not through the Microsoft.Extensions.Logging
      pipeline, so EnableRedaction() doesn't apply to it. It logs the request path, so an email in a route is written
      in full. The query string isn't part of the logged path by default.
  - q: "How do I find a user's log entries if their email is redacted?"
    a: >-
      Log the user's ID next to the redacted email. If you need to search by email, use the HMAC redactor for that
      classification. It replaces the email with a keyed hash, so the same email gives the same value in every log
      line, and nobody can read the email back without the key.
---

<!--START-->

<div style="padding: 20px 24px; margin: 24px 0; border: 1px solid #334155; border-radius: 12px; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);">
<p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: rgba(255,255,255,0.7);">Sponsored by Atlantic</p>

<p style="margin: 0 0 12px 0; font-size: 16px; line-height: 1.6; color: #ffffff;"><strong>Your engineers should be building the future, not fixing yesterday’s bugs.</strong></p>

<p style="margin: 0 0 12px 0; font-size: 16px; line-height: 1.6; color: #ffffff;">Meet Atlantic, your autonomous AI software factory. It takes engineering issues from investigation to implementation, runs tests in real environments, and delivers browser-verified, review-ready pull requests. No endless debugging cycles. No repetitive engineering work. Just more time to build what matters.</p>

<p style="margin: 0 0 12px 0; font-size: 16px; line-height: 1.6; color: #ffffff;">Stop managing the backlog. Start building the future.</p>

<p style="margin: 0 0 12px 0; font-size: 16px; line-height: 1.6; color: #ffffff;">We’re launching on Product Hunt on December 9. Join us:</p>

<a href="https://www.producthunt.com/p/atlantic" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 10px 20px; font-size: 16px; font-weight: 700; color: #1a0224; background: #ffbd39; border-radius: 8px; text-decoration: none;">Join Atlantic on Product Hunt →</a>

<p style="margin: 16px 0 8px 0; font-size: 13px; line-height: 1.5; color: rgba(255,255,255,0.6);">Want to reach thousands of .NET developers like this?</p>

<a href="https://thecodeman.net/sponsorship" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 7px 14px; font-size: 13px; font-weight: 600; color: #ffffff; background: transparent; border: 1px solid #6366f1; border-radius: 8px; text-decoration: none;">Sponsor TheCodeMan →</a>
</div>

**Keywords:** personal data in logs, .NET log redaction, keep personal data out of .NET logs, redact PII ASP.NET Core, ASP.NET Core redaction, EnableRedaction Serilog, EnableRedaction, Microsoft.Extensions.Compliance.Redaction, data classification .NET, DataClassificationAttribute, LoggerMessage redaction, Serilog redaction, PII logging .NET, GDPR logging, LogProperties, LOGGEN035, ErasingRedactor, HMAC redactor, HmacRedactor, UseSerilogRequestLogging, FakeLogger test, AI agents logging rules, CLAUDE.md

## Keeping Personal Data Out of .NET Logs

To keep personal data out of .NET logs, log through `[LoggerMessage]` methods, mark personal data parameters with a data classification attribute such as `[PersonalData]`, and turn on redaction with `EnableRedaction()` and `AddRedaction()` from `Microsoft.Extensions.Compliance.Redaction`. The logging pipeline then replaces those values before they reach any logging provider, Serilog included. Redaction doesn't touch exception messages, whole objects without classified properties, direct Serilog calls, request paths or trace tags, so those need their own rules.

Logs don't stay where you write them. A log line goes to every configured sink, often to a vendor, into backups, and it's kept for weeks or months. When a user asks you to delete their data under GDPR's right to erasure, you delete the row in the database, and their email address is still in every log archive that has it.

The way it usually gets there is ordinary. Support can't find a subscriber in the logs, so someone adds the email to a log message. An exception message includes the email to be helpful, and every catch block that logs the exception logs the email. A whole request object goes into a log line, and a year later someone adds a phone number to it.

This post shows how to keep personal data out of .NET logs with the compliance libraries from Microsoft: data classification, redaction in the `Microsoft.Extensions.Logging` pipeline, and a setup that still works with Serilog. It also covers what redaction doesn't cover, and a test that fails when an email reaches a log.

The sample is the Newsletter API from Module 10 of my [Pragmatic .NET Code Rules](https://thecodeman.net/pragmatic-dotnet-code-rules) course: Domain, Application, Infrastructure and Api projects on .NET 10, with Serilog in the Api. Every output below comes from runs on .NET SDK 10.0.404 with `Microsoft.Extensions.Compliance.*` and `Microsoft.Extensions.Telemetry.*` 10.11.0.

## How an Email Ends Up in a Log

At the start of the lesson, the Application layer logs a subscriber by ID:

```csharp
internal static partial class CreateSubscriberLog
{
    [LoggerMessage(EventId = 1001, Level = LogLevel.Information, Message = "Subscriber {SubscriberId} created")]
    public static partial void SubscriberCreated(ILogger logger, Guid subscriberId);

    [LoggerMessage(EventId = 1002, Level = LogLevel.Warning, Message = "Subscriber already exists, request rejected")]
    public static partial void DuplicateSubscriber(ILogger logger);
}
```

Then support asks for the email in the log, because the ID alone doesn't tell them who the person is. The change is two lines, and it looks correct:

```csharp
[LoggerMessage(EventId = 1001, Level = LogLevel.Information, Message = "Subscriber {SubscriberId} created for {Email}")]
public static partial void SubscriberCreated(ILogger logger, Guid subscriberId, string email);
```

The handler passes `command.Email`. Two POST requests with the same email produce this:

```text
[20:10:39 INF] Subscriber 98c74e8d-f35d-4351-9f10-936a772e199e created for ana@example.com
[20:10:39 INF] HTTP POST /api/subscribers responded 201 in 42.2278 ms
[20:10:39 WRN] Subscriber already exists, request rejected
[20:10:39 INF] HTTP POST /api/subscribers responded 409 in 3.7892 ms
```

And the 409 response body has a second copy:

```json
{"error":"A subscriber with the email 'ana@example.com' already exists."}
```

That message comes from the handler's exception, `throw new NewsletterException($"A subscriber with the email '{command.Email}' already exists.")`. The endpoint returns it to the client, and anything that logs the exception writes the email to the log.

So there are four ways in: the message template, the exception message, a whole object passed to a log call, and code that writes to the logger without going through the pipeline you protect. The rest of the post handles them one by one.

## Redaction Needs [LoggerMessage]

Redaction in .NET works on parameters that carry a data classification attribute. Those attributes only mean something on `[LoggerMessage]` methods, because that's where the source generator can see them. A `logger.LogInformation("Created for {Email}", email)` call has nothing to classify.

I checked this in a small console app with the same packages and `EnableRedaction()` turned on. The `LogInformation` call wrote the email in full:

```text
Created for ana@example.com
{"@mt":"Created for {Email}","Email":"ana@example.com","SourceContext":"Lab"}
```

In the course repository, that call doesn't compile anyway. `AnalysisLevel` is `latest-recommended`, warnings are errors, and an interpolated `LogInformation` fails with CA2254 (the template changes between calls), CA1848 (use `LoggerMessage` delegates) and CA1873 (an argument is evaluated even when the level is off). The rules that push the code to `[LoggerMessage]` for performance also put every log call in the one place where redaction works. If `[LoggerMessage]` is new to you, I covered it in [compile-time logging source generation](https://thecodeman.net/posts/compile-time-logging-source-generation).

## Classify the Data: a Taxonomy and a [PersonalData] Attribute

The fix is to mark the data, not every log call. [Data classification in .NET](https://learn.microsoft.com/en-us/dotnet/core/extensions/data-classification) gives you the types for that. The Application project gets two packages, `Microsoft.Extensions.Compliance.Abstractions` and `Microsoft.Extensions.Telemetry.Abstractions`, and two small types.

The taxonomy defines the classifications the application uses. Here there's one:

```csharp
using Microsoft.Extensions.Compliance.Classification;

namespace Newsletter.Application.Compliance;

/// <summary>
/// The data classifications used in this application. Redactors are configured per classification.
/// </summary>
public static class NewsletterTaxonomy
{
    public static string TaxonomyName => "Newsletter";

    /// <summary>Gets data that identifies a person: email address, name.</summary>
    public static DataClassification PersonalData => new(TaxonomyName, nameof(PersonalData));
}
```

The attribute is a `DataClassificationAttribute` for that classification:

```csharp
[AttributeUsage(AttributeTargets.Parameter | AttributeTargets.Property | AttributeTargets.Field)]
public sealed class PersonalDataAttribute : DataClassificationAttribute
{
    public PersonalDataAttribute()
        : base(NewsletterTaxonomy.PersonalData)
    {
    }
}
```

Both live in the Application layer, because that's where the code knows what the data means. The log methods now take the email with the attribute in front of it:

```csharp
internal static partial class CreateSubscriberLog
{
    [LoggerMessage(EventId = 1001, Level = LogLevel.Information, Message = "Subscriber {SubscriberId} created for {Email}")]
    public static partial void SubscriberCreated(ILogger logger, Guid subscriberId, [PersonalData] string email);

    [LoggerMessage(EventId = 1002, Level = LogLevel.Warning, Message = "Subscriber {Email} already exists, request rejected")]
    public static partial void DuplicateSubscriber(ILogger logger, [PersonalData] string email);
}
```

That's the whole change at the call site. The handler calls `CreateSubscriberLog.SubscriberCreated(_logger, subscriber.Id, command.Email)` the same way as before.

The handler also stops putting the email into the exception:

```csharp
if (existing is not null)
{
    CreateSubscriberLog.DuplicateSubscriber(_logger, command.Email);
    throw new NewsletterException("A subscriber with this email already exists.");
}
```

The client already knows which email it sent, so the message loses nothing.

## Enable Log Redaction in ASP.NET Core with Serilog

The attribute only marks the data. The Api decides what replaces it. It references `Microsoft.Extensions.Compliance.Redaction` and `Microsoft.Extensions.Telemetry`, and registers a redactor for the `PersonalData` classification.

.NET ships an `ErasingRedactor`, which is also the fallback for any classification without its own redactor. It replaces the value with an empty string. In the console app, with no redactor configured, the log line looks like this:

```text
Subscriber 00000000-0000-0000-0000-000000000000 created for 
```

That works, but you can't tell a removed value from an empty one. The course API uses a redactor that writes a fixed mask:

```csharp
using Microsoft.Extensions.Compliance.Redaction;

namespace Newsletter.Api.Logging;

/// <summary>
/// Replaces a classified value with a fixed mask, so it is visible that something was removed.
/// </summary>
internal sealed class MaskingRedactor : Redactor
{
    private const string Mask = "[redacted]";

    public override int GetRedactedLength(ReadOnlySpan<char> input) => Mask.Length;

    public override int Redact(ReadOnlySpan<char> source, Span<char> destination)
    {
        Mask.AsSpan().CopyTo(destination);
        return Mask.Length;
    }
}
```

This is the logging setup in `Program.cs`:

```csharp
builder.Services.AddSerilog();

// EnableRedaction() replaces the logger factory that AddSerilog() registered,
// so Serilog is added back as the only provider. Values marked [PersonalData] are masked
// in the Microsoft.Extensions.Logging pipeline, before they reach any Serilog sink.
builder.Logging.ClearProviders();
builder.Logging.AddSerilog();
builder.Logging.EnableRedaction();
builder.Services.AddRedaction(redaction =>
    redaction.SetRedactor<MaskingRedactor>(new DataClassificationSet(NewsletterTaxonomy.PersonalData)));
```

The same two requests now log this:

```text
[20:05:08 INF] Subscriber 8ba392c4-0e12-487e-8526-8814df5b9d5c created for [redacted] a367623d874621419df6405d9ccabd86
[20:05:08 INF] HTTP POST /api/subscribers responded 201 in 47.7585 ms a367623d874621419df6405d9ccabd86
[20:05:08 WRN] Subscriber [redacted] already exists, request rejected 02c5356cbef1a169a3ef16643e31a136
[20:05:08 INF] HTTP POST /api/subscribers responded 409 in 3.6667 ms 02c5356cbef1a169a3ef16643e31a136
```

And the 409 body is `{"error":"A subscriber with this email already exists."}`. The value is replaced before Serilog sees it, so the structured property is redacted too, not only the rendered text. In the console app, with Serilog's JSON formatter, the same log event looks like this:

```json
{"@mt":"Subscriber {SubscriberId} created for {Email}","Email":"[redacted]","SubscriberId":"00000000-0000-0000-0000-000000000000","EventId":{"Id":1,"Name":"Created"}}
```

Support still gets the subscriber ID, which is what they need to find the person in the admin tool.

### Why Serilog Stops Working After EnableRedaction()

The comment above the redaction block is there for a reason. `EnableRedaction()` works by replacing the logger factory with one that redacts. `builder.Services.AddSerilog()` also replaces the logger factory. The last registration wins, and nothing reports an error.

If you add only `EnableRedaction()` and `AddRedaction()` after `AddSerilog()`, without `ClearProviders()` and `AddSerilog()` on the logging builder, the app builds and runs, and the console changes to this:

```text
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5081
info: Newsletter.Application.Subscribers.CreateSubscriber.CreateSubscriberCommandHandler[1001]
      Subscriber 4f912c11-a74a-49b2-a139-6875878975a1 created for [redacted]
[20:05:45 INF] HTTP POST /api/subscribers responded 201 in 48.3712 ms df3a976fdc19899a4218b302bab78029
```

The email is still redacted, but the application logs now go to the default console logger, not to Serilog. Only the request log line keeps the Serilog format, because `UseSerilogRequestLogging()` writes to Serilog directly. Every Serilog sink you configured, such as the OTLP sink in the course, stops getting the application logs.

The order that works is: `ClearProviders()`, `AddSerilog()` on the logging builder so Serilog is the only provider, then `EnableRedaction()`. Redaction happens in the `Microsoft.Extensions.Logging` pipeline, and Serilog receives the values after they are replaced.

## What .NET Log Redaction Doesn't Cover

Redaction replaces classified values that go through the `Microsoft.Extensions.Logging` pipeline. Everything else reaches the sinks as it is. I tested each case in the console app, with Serilog as the provider and the same `[redacted]` redactor.

![What .NET log redaction covers: a LoggerMessage parameter marked PersonalData is masked by EnableRedaction before Serilog, while exception messages, whole objects, direct Serilog calls, request logging and Activity tags keep the email](/images/blog/posts/keep-personal-data-out-of-dotnet-logs/what-redaction-covers.webp)

| What I logged | Result |
|---|---|
| `[LoggerMessage]` parameter with `[PersonalData]` | `[redacted]` |
| Exception whose message contains the email | email in the log |
| Whole object without classified properties | email in the log, through `ToString()` |
| `[LogProperties]` object, `Email` classified, `Phone` not | `Email` redacted, `Phone` in the log |
| Serilog's static `Log.Information(...)` | email in the log |
| `UseSerilogRequestLogging()` with the email in the route | email in the log |
| `ILogger.LogInformation(...)` extension | email in the log |
| `Activity` tag | email in the trace |

### Exceptions

This method has no classified parameters, only the exception:

```csharp
[LoggerMessage(EventId = 2, Level = LogLevel.Warning, Message = "Create subscriber failed")]
public static partial void Failed(ILogger logger, Exception exception);
```

Passing an exception whose message contains the email writes the email to the log in full:

```text
Create subscriber failed
System.InvalidOperationException: A subscriber with the email 'ana@example.com' already exists.
```

Redaction doesn't parse exception messages. The only fix is not to put personal data in them, which is the change the handler got above. This also applies to exceptions you don't throw yourself. A unique constraint error from the database, for example, can include the duplicate value.

### Whole Objects

A record passed as a parameter is logged with its `ToString()`, and a record's `ToString()` prints every property:

```text
Received ChangeEmailCommand { SubscriberId = 00000000-0000-0000-0000-000000000000, NewEmail = ana@example.com }
```

If the type has a classified property, the source generator doesn't allow this. I added `[property: PersonalData]` to `CreateSubscriberCommand` in the course repository and a log method that takes the whole command. The build failed:

```text
error LOGGEN035: Parameter "command" of logging method "Received" has a sensitive field/property in its type
error CS8795: Partial method 'CreateSubscriberLog.Received(ILogger, CreateSubscriberCommand)' must have an implementation part because it has accessibility modifiers.
```

The generator reports LOGGEN035 and doesn't generate the method, so even without warnings as errors you can't build it. The way out is `[LogProperties]`, which logs each property as its own value and redacts the classified ones. In the console app I gave the command a `Phone` property:

```csharp
public sealed record CreateSubscriberCommand([property: PersonalData] string Email, string FirstName, string Phone);

[LoggerMessage(EventId = 4, Level = LogLevel.Information, Message = "Received create subscriber command")]
public static partial void ReceivedProps(ILogger logger, [LogProperties] CreateSubscriberCommand command);
```

```json
{"@mt":"Received create subscriber command","command.Email":"[redacted]","command.Phone":"+381601234567","command.FirstName":"Ana"}
```

`Email` is redacted. `Phone` and `FirstName` aren't, because nobody classified them. That's the problem with logging whole objects even when redaction works: the next property someone adds is logged by default. The rule in the course is to log the fields you need, one parameter each, and classify the ones that identify a person.

### Logs That Skip the Pipeline

Serilog's static `Log.Information("Created for {Email}", email)` writes straight to Serilog, so `EnableRedaction()` never sees it. In the course API, `Log` is used only in `Program.cs` for startup errors, and an architecture test keeps Serilog out of the Domain and Application projects:

```csharp
[Theory]
[InlineData("Domain")]
[InlineData("Application")]
public void Inner_Layers_Should_Not_Depend_On_Serilog(string layer)
{
    TestResult result = Types
        .InAssembly(Layers.ByName(layer))
        .ShouldNot()
        .HaveDependencyOn("Serilog")
        .GetResult();

    result.ShouldPass($"{layer} logs through Microsoft.Extensions.Logging (ILogger + [LoggerMessage]). Serilog is configured in Newsletter.Api only.");
}
```

More on these tests in [Architecture Tests in .NET: Test What the Compiler Can't See](https://thecodeman.net/posts/architecture-tests-dotnet-what-the-compiler-cant-see).

`UseSerilogRequestLogging()` also writes straight to Serilog. You could see it in the gotcha output above: the request line kept the Serilog format when the application logs didn't. It logs the request path, so personal data in a route goes into the log unchanged. I added a route to the course API that takes an email and called it:

```text
[20:15:15 INF] HTTP GET /api/subscribers/by-email/ana@example.com responded 404 in 1.3131 ms
```

The query string isn't part of the logged path by default, but the route is. Keep personal data out of routes, and send it in the request body instead.

### Traces

Redaction is part of logging, not tracing. `activity.SetTag("newsletter.subscriber.email", email)` ends up in the trace exactly as written:

```text
SPAN  newsletter.subscriber.email=ana@example.com
```

The course API tags its spans with IDs only, such as `newsletter.article.id`, and the same rule goes into the instructions for AI agents later in this post.

> This post covers lesson 10.03 (Keeping Sensitive Data Out of Logs) from Module 10 of my [Pragmatic .NET Code Rules](https://thecodeman.net/pragmatic-dotnet-code-rules) course. The module also adds Serilog and `[LoggerMessage]` logging, OpenTelemetry traces and metrics with the Aspire dashboard, and gives Claude Code access to those traces through MCP.

## Finding a User in Redacted Logs: IDs or the HMAC Redactor

The course API logs the subscriber ID next to the redacted email. Support looks up the ID in the admin tool, and the logs never have the email.

If you need to search the logs by email, there's a second built-in redactor. `HmacRedactor` replaces a value with an HMAC-SHA256 hash and a key ID. The same email gives the same value in every log line, and without the key the value can't be turned back into the email. In the console app I added a second classification, `PersonalIdentifier`, and registered the HMAC redactor for it with the key from configuration:

```csharp
builder.Services.AddRedaction(redaction =>
{
    redaction.SetRedactor<MaskingRedactor>(new DataClassificationSet(Taxonomy.PersonalData));
    redaction.SetHmacRedactor(
        builder.Configuration.GetSection("Redaction:Hmac"),
        new DataClassificationSet(Taxonomy.PersonalIdentifier));
});
```

The section has a `KeyId` and a base64 `Key`. Logging the same email twice and then a different one:

```text
Lookup for 7:waeQ5BuoBRrzFWlqaQk66Q==
Lookup for 7:waeQ5BuoBRrzFWlqaQk66Q==
Lookup for 7:AludTc1lRXBbLQPC+9zcjw==
```

To find a person, a tool with the same key computes the value for their email and searches for it. The key is a secret. Anyone who has it can check whether a given email appears in the logs, so keep it in a secret store, not in `appsettings.json`.

## Testing for Personal Data in Logs with FakeLogger

Redaction protects the parameters someone remembered to classify. The next log method that takes an email without `[PersonalData]` writes it in full, and nothing in the build notices. For that I added a test to the course repository's unit test project. It isn't part of the course repo, I wrote it for this post.

The test uses `FakeLogger` from `Microsoft.Extensions.Diagnostics.Testing`, with the same `EnableRedaction()` call as the Api. It runs the create-subscriber use case twice, once to create and once to hit the duplicate, and checks every log record and the exception:

```csharp
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Testing;

using Newsletter.Application.Exceptions;
using Newsletter.Application.Subscribers.CreateSubscriber;
using Newsletter.Infrastructure;

namespace Newsletter.Tests;

public sealed class PersonalDataLogTests
{
    private const string Email = "ana@example.com";

    [Fact]
    public async Task CreateSubscriber_NeverWritesTheEmailToLogsOrExceptions()
    {
        using ServiceProvider provider = BuildServices();
        CreateSubscriberCommandHandler handler = provider.GetRequiredService<CreateSubscriberCommandHandler>();
        var command = new CreateSubscriberCommand(Email, "Ana");

        await handler.HandleAsync(command);
        NewsletterException duplicate = await Assert.ThrowsAsync<NewsletterException>(() => handler.HandleAsync(command));

        Assert.DoesNotContain(Email, duplicate.Message, StringComparison.OrdinalIgnoreCase);

        IReadOnlyList<FakeLogRecord> records = provider.GetFakeLogCollector().GetSnapshot();
        Assert.NotEmpty(records);
        Assert.All(records, record => Assert.DoesNotContain(Email, Render(record), StringComparison.OrdinalIgnoreCase));
    }

    private static ServiceProvider BuildServices()
    {
        var services = new ServiceCollection();

        // Same pipeline as the Api: redaction inside Microsoft.Extensions.Logging.
        // No redactor is configured, so the fallback (ErasingRedactor) handles every classified value.
        services.AddLogging(logging => logging.EnableRedaction().AddFakeLogging());
        services.AddRedaction();

        services.AddInfrastructure();
        services.AddTransient<CreateSubscriberCommandHandler>();

        return services.BuildServiceProvider();
    }

    // Everything a sink could write: the message, every structured value, and the exception.
    private static string Render(FakeLogRecord record) =>
        string.Join(
            " | ",
            [
                record.Message,
                .. record.StructuredState?.Select(pair => $"{pair.Key}={pair.Value}") ?? [],
                record.Exception?.ToString() ?? string.Empty,
            ]);
}
```

The test doesn't use the `[redacted]` redactor from the Api. It only checks that the email never shows up, so the fallback `ErasingRedactor` is enough. The test project references the Application and Infrastructure projects and three packages: `Microsoft.Extensions.Diagnostics.Testing`, `Microsoft.Extensions.Compliance.Redaction` and `Microsoft.Extensions.Telemetry`. It builds clean with all of the course's analyzers and passes `dotnet format --verify-no-changes`.

With the code from this post, the test project goes from 1 to 2 tests, both green, next to the 16 architecture tests. Then I removed `[PersonalData]` from the email parameter of `SubscriberCreated`:

```text
Failed Newsletter.Tests.PersonalDataLogTests.CreateSubscriber_NeverWritesTheEmailToLogsOrExceptions [80 ms]
Error Message:
 Assert.All() Failure: 1 out of 2 items in the collection did not pass.
[0]: Item:  [08:39.749,  info] Subscriber 30b60176-4d68-4024-94dd-7610b9c62444 created for ana@example.com
     Error: Assert.DoesNotContain() Failure: Sub-string found
                                            ↓ (pos 60)
            String: ···"9c62444 created for ana@example.com | Ema"···
            Found:  "ana@example.com"
```

On the version from the start of the post, where the email is in the exception message, it fails on the exception before it gets to the logs:

```text
Assert.DoesNotContain() Failure: Sub-string found
                             ↓ (pos 29)
String: ···"ber with the email 'ana@example.com' alre"···
Found:  "ana@example.com"
```

The test covers one use case. For a real application, run the same check over each use case that handles personal data, with a test value that can't appear by accident.

## Rules for AI Agents That Write Logs

Coding agents learned logging from public code, and a lot of public code uses `_logger.LogInformation` with string interpolation, logs whole request objects, and puts emails in messages. In this repository the build rejects most of that, and an agent that runs the build gets the rule IDs and can fix the code itself. What the build can't reject is an unclassified email parameter in a correct `[LoggerMessage]` method. That's why the rules are also written down for the agent, in the "Logging & observability" section of the repository's `CLAUDE.md`:

```markdown
## Logging & observability

- Log through `ILogger` and `[LoggerMessage]` methods only, in a `<UseCase>Log` class next to the handler. Never call `logger.LogInformation(...)` directly and never interpolate a log template - CA1848, CA1873 and CA2254 fail the build.
- Placeholders are PascalCase, and the number of placeholders matches the parameters (CA1727, CA2017).
- Personal data (email, name) is marked `[PersonalData]` so it is masked. Never log a whole request, command or entity, and never put personal data in an exception message.
- Serilog is configured in Newsletter.Api only. Domain and Application never reference Serilog (architecture test).
- New spans: `ApplicationDiagnostics.Source.StartActivity("<UseCase>")`, tags named `newsletter.<entity>.<field>`.
```

Each rule has something behind it that fails when it's broken. The analyzers catch templates and direct `LogInformation` calls, LOGGEN035 catches a classified object logged whole, the architecture test catches Serilog in the inner layers, and the test from the previous section catches an email that got through without a classification. The same checks run for a developer and for an agent, and in CI they run on every pull request, as in [.NET CI Quality Gates in GitHub Actions](https://thecodeman.net/posts/dotnet-ci-quality-gates-github-actions).

## FAQ

### How do I keep personal data out of logs in ASP.NET Core?

Log through `[LoggerMessage]` methods, mark personal data parameters with a `DataClassificationAttribute` such as `[PersonalData]`, call `EnableRedaction()` on the logging builder and register a redactor for that classification with `AddRedaction()`. The value is replaced before it reaches any logging provider. Keep personal data out of exception messages too, because exceptions are not redacted.

### Why does Serilog stop working after I call EnableRedaction()?

`EnableRedaction()` and `AddSerilog()` on the service collection both replace the logger factory, and the last one wins without an error. Call `builder.Logging.ClearProviders()`, then `builder.Logging.AddSerilog()`, then `builder.Logging.EnableRedaction()`, so Serilog runs as a provider behind the redacting logger.

### Does .NET redaction remove personal data from exception messages?

No. Redaction applies to classified parameters and properties of `[LoggerMessage]` methods. An exception is passed to the sinks as it is, so an email in `exception.Message` is written to the log in full. Don't put personal data in exception messages.

### What is the LOGGEN035 warning?

LOGGEN035 means a `[LoggerMessage]` parameter is a type that has a classified property, and the whole object is logged without `[LogProperties]`. The source generator doesn't generate the method, so the build fails. Add `[LogProperties]` to log the properties one by one with redaction, or log only the fields you need.

### Is the default .NET redactor enough?

The fallback redactor is `ErasingRedactor`, which replaces the value with an empty string. It works, but in the log you can't tell a removed value from an empty one. A custom `Redactor` that writes a fixed mask like `[redacted]` is about ten lines of code.

### Does Serilog request logging redact personal data?

No. `UseSerilogRequestLogging()` writes to Serilog directly, not through the `Microsoft.Extensions.Logging` pipeline, so `EnableRedaction()` doesn't apply to it. It logs the request path, so an email in a route is written in full. The query string isn't part of the logged path by default.

### How do I find a user's log entries if their email is redacted?

Log the user's ID next to the redacted email. If you need to search by email, use the HMAC redactor for that classification. It replaces the email with a keyed hash, so the same email gives the same value in every log line, and nobody can read the email back without the key.

## Wrapping Up

To keep personal data out of .NET logs, log through `[LoggerMessage]`, so every log call has parameters that can carry a classification, mark personal data with a `DataClassificationAttribute`, and turn on `EnableRedaction()` in the right order with Serilog. Then keep in mind where redaction stops: exception messages, whole objects, direct Serilog calls, request paths and trace tags reach the sinks unchanged.

Redaction also only applies to new log lines. If emails are already in your log archives, removing them is a separate retention and cleanup job.

The parts that make it hold over time are the checks: the analyzers, LOGGEN035, the architecture test, and a test that fails when an email shows up in a log record. They work the same whether a developer or an agent wrote the log line.

For the basics, see [Structured Logging with Serilog](https://thecodeman.net/posts/structured-logging-with-serilog) and [Getting Started with OpenTelemetry in .NET](https://thecodeman.net/posts/getting-started-with-opentelemetry). The redaction APIs are documented in [Data redaction in .NET](https://learn.microsoft.com/en-us/dotnet/core/extensions/data-redaction) on Microsoft Learn.

This post is based on Module 10 of [Pragmatic .NET Code Rules](https://thecodeman.net/pragmatic-dotnet-code-rules). The course goes through the full setup step by step: EditorConfig, analyzers, `Directory.Build.props`, architecture tests, CI quality gates, and logging and observability.

That's all from me today.

<!--END-->
