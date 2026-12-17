# Griffin.OpenTelemetryCollector

OpenTelemetry tracing, metrics, and logging for ASP.NET Core. It configures instrumentation for ASP.NET Core, HTTP clients, EF Core, Npgsql, gRPC, and runtime metrics, and exports to OTLP, Prometheus, Jaeger, Zipkin, Grafana, or the console.

::: tip
Call `AddCustomObservability` on the `WebApplicationBuilder` and `UseCustomObservability` on the application. Exporters and signals are chosen through `ObservabilityOptions`.
:::

## When to use

- You want traces, metrics, and logs from an ASP.NET Core service with one setup call.
- You export telemetry to a collector, Aspire dashboard, Prometheus, or Jaeger.

## Install

```bash
dotnet add package Griffin.OpenTelemetryCollector
```

## Griffin dependencies

- `Griffin.Core`
- `Griffin.Web`

## Registration

```csharp
using Griffin.OpenTelemetryCollector;

var builder = WebApplication.CreateBuilder(args);

builder.AddCustomObservability();

var app = builder.Build();

app.UseCustomObservability();
app.Run();
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/OpenTelemetryCollector/Extensions.cs#L33)

Configuration:

```json
{
  "ObservabilityOptions": {
    "InstrumentationName": "Orders.Api",
    "ServiceName": "orders-api",
    "MetricsEnabled": true,
    "TracingEnabled": true,
    "LoggingEnabled": true,
    "UsePrometheusExporter": true,
    "UseOTLPExporter": true,
    "UseAspireOTLPExporter": false,
    "OTLPOptions": {
      "OTLPGrpcExporterEndpoint": "http://localhost:4317"
    }
  }
}
```

`InstrumentationName` is required. It names the meter and activity source used by the service.

## Options

| Option | Default | Effect |
|---|---|---|
| `InstrumentationName` | none (required) | Name of the meter and activity source. |
| `ServiceName` | none | OpenTelemetry resource name. |
| `MetricsEnabled` | `true` | Registers metrics instrumentation. |
| `TracingEnabled` | `true` | Registers tracing instrumentation. |
| `LoggingEnabled` | `true` | Registers the OpenTelemetry logger provider. |
| `UsePrometheusExporter` | `true` | Serves `/metrics` for Prometheus scraping. |
| `UseOTLPExporter` | `true` | Exports to the OTLP endpoint in `OTLPOptions`. |
| `UseAspireOTLPExporter` | `true` | Exports to the Aspire dashboard endpoint. |
| `UseJaegerExporter`, `UseZipkinExporter`, `UseGrafanaExporter`, `UseConsoleExporter` | `false` | Additional exporters. |

## Instrumentation

- Metrics: ASP.NET Core, HTTP client, process, and runtime, plus the `InstrumentationName` meter and the ASP.NET Core hosting and Kestrel meters.
- Tracing: HTTP client, gRPC client, EF Core, ASP.NET Core hosting and Kestrel sources, and the `InstrumentationName` activity source. Exceptions are recorded with `SetErrorStatusOnException`.
- Inbound HTTP tracing applies a request filter. Review the filter in `Extensions.cs` before relying on which requests are traced.

## API reference

| Type or method | Purpose |
|---|---|
| `AddCustomObservability(this WebApplicationBuilder)` | Registers OpenTelemetry signals and exporters from `ObservabilityOptions`. |
| `UseCustomObservability(this WebApplication)` | Maps the Prometheus scraping endpoint when enabled. |
| `ObservabilityOptions` | Signals, exporters, and endpoints. |
| `ObservabilityPipelineBehavior<,>` | MediatR pipeline behavior that adds observability around requests. |

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/OpenTelemetryCollector/Extensions.cs#L178)

## Notes and limitations

- `UseOTLPExporter` and `UseAspireOTLPExporter` both default to `true`, so traces go to two OTLP endpoints. Set one of them to `false`.
- The Aspire branch also requires `OTLPOptions` to be bound, even when only the Aspire dashboard is used. Include the section in every environment.
