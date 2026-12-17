# Griffin.Mapster

Object mapping with Mapster. It scans assemblies for mapping configurations and registers a singleton `IMapper`.

::: tip
Call `AddCustomMapster` with the assemblies that contain your `IRegister` implementations. Mapster configuration is global, so register it once at startup.
:::

## When to use

- You map entities to DTOs and want mapping rules kept in one place.
- You want a single, shared `IMapper` in dependency injection.

## Install

```bash
dotnet add package Griffin.Mapster
```

## Griffin dependencies

None.

## Registration

```csharp
using Griffin.Mapster;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCustomMapster(typeof(Program).Assembly);

var app = builder.Build();
app.Run();
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Mapster/Extensions.cs#L10-L17)

## Mapping configuration

Implement `IRegister` to define mappings. Mapster discovers these classes in the assemblies you pass.

```csharp
using Mapster;

public sealed record Order(Guid Id, decimal Amount);
public sealed record OrderDto(Guid Id, decimal Total);

public sealed class OrderMappingConfig : IRegister
{
    public void Register(TypeAdapterConfig config)
    {
        config.NewConfig<Order, OrderDto>()
            .Map(dest => dest.Total, src => src.Amount);
    }
}
```

## Using the mapper

```csharp
public sealed class GetOrderHandler(IMapper mapper)
{
    public OrderDto Handle(Order order) => mapper.Map<OrderDto>(order);
}
```

## API reference

| Type or method | Purpose |
|---|---|
| `AddCustomMapster(params Assembly[])` | Scans the assemblies for `IRegister` and registers a singleton `IMapper`. |
| `IMapper` | Mapster mapper used through dependency injection. |

## Notes and limitations

- Mapster config is static and shared across the process. Tests that change configuration affect other tests in the same process.
- Scanning happens once at registration. Mappings added after startup are not picked up.
