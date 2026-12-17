# Griffin.OpenApi

Griffin.OpenApi generates the OpenAPI document for ASP.NET Core and maps the interactive UIs. It adds a bearer security scheme to the document, Swagger UI with one entry per API version, and the Scalar API reference.

::: tip
Call `AddAspnetOpenApi` before `Build()` and `UseAspnetOpenApi` after it. Add `AddCustomVersioning` from `Griffin.Web` first so the Swagger entries exist.
:::

## When to use

- You want an OpenAPI document for your minimal APIs or controllers.
- You want a browsable API reference during development.

## Install

```bash
dotnet add package Griffin.OpenApi
```

## Griffin dependencies

None. The package references `Microsoft.AspNetCore.OpenApi`, `Scalar.AspNetCore`, and Swagger UI.

## Registration

```csharp
using Griffin.OpenApi;
using Griffin.Web;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCustomVersioning();
builder.Services.AddAspnetOpenApi();

var app = builder.Build();

app.UseAspnetOpenApi();
app.MapMinimalEndpoints();

app.Run();
```

## What gets documented

`AddAspnetOpenApi` registers the `v1` document and adds `SecuritySchemeDocumentTransformer`, which declares the bearer security scheme. Endpoints in the document come from the routes you map, so a secured endpoint is described with the scheme it requires.

```csharp
public sealed class GetOrderEndpoint : IMinimalEndpoint
{
    public IEndpointRouteBuilder MapEndpoint(IEndpointRouteBuilder builder)
    {
        builder.MapGet("/orders/{id:guid}", (Guid id) => Results.Ok(new { id }))
            .WithName("GetOrder")
            .WithSummary("Returns one order.")
            .WithTags("Orders")
            .RequireAuthorization();

        return builder;
    }
}
```

Use `WithName`, `WithSummary`, `WithTags`, and `WithDescription` to name the operation and group it in the UI. These are standard Minimal API methods.

## Endpoints

`UseAspnetOpenApi` exposes these paths:

| Path | Content |
|---|---|
| `/openapi/v1.json` | OpenAPI document for `v1`. |
| `/swagger` | Swagger UI, with one entry per discovered API version. |
| Scalar default route | Scalar API reference, reading `/openapi/{documentName}.json`. |

Swagger UI builds its entries from `DescribeApiVersions`, so each version found by versioning appears as a separate entry. Each entry loads `/openapi/{group}.json`.

## Adding a version

`AddAspnetOpenApi` registers only `v1`. Register each additional document yourself, using the same name that versioning uses:

```csharp
builder.Services.AddOpenApi("v2", options =>
{
    options.AddDocumentTransformer<SecuritySchemeDocumentTransformer>();
});
```

::: warning
If versioning reports `v2` but no `v2` document is registered, the Swagger entry for `v2` loads a missing file.
:::

## Production

Swagger UI and Scalar are meant for development and internal use. Limit them to the development environment:

```csharp
if (app.Environment.IsDevelopment())
{
    app.UseAspnetOpenApi();
}
```

The OpenAPI document also reveals every route and model you expose. Review it before publishing it.

## API reference

| Type / Member | Purpose |
|---|---|
| `AddAspnetOpenApi(this IServiceCollection)` | Registers the `v1` document with the security scheme transformer. |
| `UseAspnetOpenApi(this WebApplication)` | Maps the OpenAPI document, Swagger UI, and Scalar. |
| `SecuritySchemeDocumentTransformer` | Adds the bearer security scheme to a document. |

## Limitations and notes

- Only `v1` is registered by `AddAspnetOpenApi`. Register other versions as shown above.
- Swagger UI and Scalar are not restricted by default. Map them only where you need them.
- The OpenAPI document is generated from routes and types. Hide internal endpoints from it, or do not map them.
