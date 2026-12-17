# Griffin.Validation

Griffin.Validation adds a MediatR pipeline behavior that runs FluentValidation validators before a request reaches its handler. A failed validation throws a `Griffin.Core` `ValidationException`, which `Griffin.ProblemDetails` returns as HTTP 400. The handler never runs for invalid input.

::: tip
Keep validators next to the request they validate. The behavior finds them through dependency injection, so you do not register them one by one.
:::

## When to use

- You use FluentValidation for command and query input.
- You want validation to run once, centrally, instead of at the top of each handler.

## Install

```bash
dotnet add package Griffin.Validation
```

## Griffin dependencies

- `Griffin.Core` (project reference). Provides the `ValidationException` thrown on failure.

NuGet dependencies are FluentValidation 12.1.1 and MediatR 14.0.0.

## Registration

Register validators with FluentValidation's dependency-injection helpers, then register the behavior with MediatR.

```csharp
using FluentValidation;
using Griffin.Validation;
using MediatR;

builder.Services.AddValidatorsFromAssemblyContaining<CreateOrderValidator>();

builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssemblyContaining<CreateOrderValidator>();
    cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
});
```

`AddValidatorsFromAssemblyContaining` is provided by the `FluentValidation.DependencyInjectionExtensions` package. Griffin.Validation does not reference that package, so add it to your application.

## Components

| Type | Purpose |
|---|---|
| `ValidationBehavior<TRequest, TResponse>` | Resolves `IValidator<TRequest>` from DI. When a validator exists, it validates the request and throws on failure. When no validator exists, the request continues unchanged. |
| `Extensions.HandleValidationAsync` | Validates a request and throws `ValidationException` with the first error message. |

## Usage

```csharp
using FluentValidation;
using MediatR;

public sealed record CreateOrder(string CustomerId, int Quantity) : IRequest<Guid>;

public sealed class CreateOrderValidator : AbstractValidator<CreateOrder>
{
    public CreateOrderValidator()
    {
        RuleFor(x => x.CustomerId).NotEmpty();
        RuleFor(x => x.Quantity).GreaterThan(0).WithMessage("Quantity must be at least 1.");
    }
}
```

Sending `new CreateOrder("c-1", 0)` throws before the handler runs. With `Griffin.ProblemDetails` enabled, the caller gets a 400 response with the message `Quantity must be at least 1.`.

```csharp
// The handler is never called for invalid input.
var orderId = await sender.Send(new CreateOrder("c-1", 0), ct);
```

## Behavior details

- Only the first failed rule's message is reported. Other failures are not included in the exception.
- Requests without a registered validator pass through unchanged.

## API reference

| Type / Member | Purpose |
|---|---|
| `ValidationBehavior<TRequest, TResponse>` | Pipeline behavior. Register with `AddOpenBehavior(typeof(ValidationBehavior<,>))`. |
| `HandleValidationAsync<TRequest>(this IValidator<TRequest>, TRequest)` | Runs validation and throws on the first error. |

## Limitations and notes

- Only the first error message is included. Use FluentValidation directly in a handler if you need every error in a response.
- The `ValidationError` and `ValidationResultModel` types exist in the package, but the behavior does not use them. Do not rely on them for the response shape.
- Register the behavior before behaviors that should see only valid input, because the pipeline runs in registration order.
