# Griffin.Utils

Small helpers shared across Griffin modules: type and assembly discovery, a static service locator for code that cannot receive services through constructors, and a scope that removes the synchronization context for an async block.

::: tip
Prefer constructor injection. Use `ServiceLocator` only where DI is not available.
:::

## When to use

- You need to find types or assemblies at startup, for example to pass assemblies to a Griffin registration method.
- You need a service from a static context.
- You want async code to continue without capturing the synchronization context.

## Install

```bash
dotnet add package Griffin.Utils
```

## Griffin dependencies

None.

## Discovering assemblies

```csharp
using Griffin.Utils;

var assemblies = TypeProvider
    .GetReferencedAssemblies(typeof(Program).Assembly)
    .ToArray();

builder.AddCustomWolverine(builder.Environment, TransportType.InMemory, null, assemblies);
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Utils/TypeProvider.cs#L41)

`GetApplicationPartAssemblies` returns the application part assemblies for a root assembly. Use it when a modular app loads feature modules as separate assemblies.

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Utils/TypeProvider.cs#L74)

## Service locator

Set the provider once at startup, then resolve services anywhere.

```csharp
using Griffin.Utils;

var app = builder.Build();
ServiceLocator.SetLocatorProvider(app.Services);
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Utils/ServiceLocator.cs#L24)

```csharp
var clock = ServiceLocator.Current.GetInstance(typeof(TimeProvider));
```

## No synchronization context scope

```csharp
using Griffin.Utils;

using (NoSynchronizationContextScope.Enter())
{
    await SlowIoAsync();
}
```

[snippet source](https://github.com/meysamhadeli/griffin/blob/main/src/Utils/NoSynchronizationContextScope.cs#L5)

## API reference

| Member | Purpose |
|---|---|
| `TypeProvider.GetTypeFromAnyReferencingAssembly(string)` | Finds a type by name in referencing assemblies. |
| `TypeProvider.GetFirstMatchingTypeFromCurrentDomainAssembly(string)` | Finds a type by name in loaded assemblies. |
| `TypeProvider.GetReferencedAssemblies(Assembly?)` | Lists the root assembly and its referenced assemblies. |
| `TypeProvider.GetApplicationPartAssemblies(Assembly)` | Lists application part assemblies for a root assembly. |
| `ServiceLocator.SetLocatorProvider(IServiceProvider)` | Sets the static provider. |
| `ServiceLocator.GetInstance(Type)` | Resolves a service from the static provider. |
| `NoSynchronizationContextScope.Enter()` | Returns a disposable scope that clears the synchronization context. |

## Notes and limitations

- `ServiceLocator` hides dependencies. Use it only where constructor injection is not possible.
- Resolution through `ServiceLocator` requires `SetLocatorProvider` to be called first.
- `NoSynchronizationContextScope` changes the context for the code inside the scope. Do not use it in code that updates UI or depends on the request context.
