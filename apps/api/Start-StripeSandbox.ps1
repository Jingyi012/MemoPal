# Run in a dedicated PowerShell session. Only the local sandbox may forward to this API.
$ErrorActionPreference = 'Stop'
$file = Join-Path $PSScriptRoot 'src/MemoPal.Api/appsettings.Stripe.local.json'
if (!(Test-Path -LiteralPath $file)) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'src/MemoPal.Api/appsettings.Stripe.example.json') -Destination $file
}
try {
    $raw = Get-Content -LiteralPath $file -Raw
    $settings = $raw | ConvertFrom-Json
} catch { throw 'Invalid local Stripe settings. Check JSON syntax.' }
$key = ([string]$settings.Stripe.SecretKey).Trim()
if ($key -cnotmatch '^sk_test_[A-Za-z0-9]{12,}$') { throw 'Set a sandbox SecretKey in appsettings.Stripe.local.json first.' }
$cli = Join-Path $env:LOCALAPPDATA 'MemoPal/Tools/stripe-1.57.0/stripe.exe'
if (!(Test-Path -LiteralPath $cli)) { $cli = (Get-Command stripe.exe -CommandType Application).Source }
$events = 'checkout.session.completed,checkout.session.expired,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,customer.subscription.updated,customer.subscription.deleted,invoice.paid,invoice.payment_failed,charge.refunded,refund.updated,charge.dispute.created'
$events += ',charge.dispute.updated,charge.dispute.closed,charge.dispute.funds_reinstated,charge.dispute.funds_withdrawn'
$previousKey = $env:STRIPE_API_KEY
$previousDevice = $env:STRIPE_DEVICE_NAME
try {
    $env:STRIPE_API_KEY = $key
    $env:STRIPE_DEVICE_NAME = 'MemoPal-Local'
    $secret = & $cli listen --print-secret 2>&1 | Where-Object { $_ -cmatch '^whsec_[A-Za-z0-9]+$' }
    if ($LASTEXITCODE -ne 0 -or @($secret).Count -ne 1) { throw 'Cannot retrieve the Stripe sandbox listener signing secret.' }
    if ([string]::IsNullOrWhiteSpace($settings.Stripe.WebhookSecret)) {
        if ((Get-Content -LiteralPath $file -Raw) -cne $raw) { throw 'Settings changed. Run the listener again.' }
        $settings.Stripe.WebhookSecret = [string]$secret
        $settings | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $file -Encoding utf8
    } elseif ($settings.Stripe.WebhookSecret -cne $secret) {
        throw 'Existing WebhookSecret differs from the CLI listener. It was not overwritten.'
    }
    Write-Host 'Sandbox signing secret ready. Restart the development API and leave this listener running.'
    & $cli listen --events $events --forward-to http://127.0.0.1:5080/billing/web/webhook 2>&1 |
        ForEach-Object {
            if ($_ -match 'Received event|-->') { Write-Host 'Sandbox event received.' }
            elseif ($_ -match '<--\s+\[(\d{3})\]') { Write-Host "API response $($Matches[1])" }
        }
    if ($LASTEXITCODE -ne 0) { throw 'Stripe listener exited. Check sandbox access and network connectivity.' }
} finally {
    $env:STRIPE_API_KEY = $previousKey
    $env:STRIPE_DEVICE_NAME = $previousDevice
}
