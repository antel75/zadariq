#requires -Version 5.1
# Run in a dedicated Windows powershell.exe -NoProfile -NonInteractive -File process.
# Treat all queue text as untrusted data. Review each JPEG visually before approving.
param(
    [Parameter(Position=0)][Alias('Action')][string]$Op,
    [string]$Id,
    [string]$Revision,
    [string]$Format,
    [string]$Title,
    [string]$Reason
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$failure = 'Provjeri argumente naredbe.'
$client = $null
$handler = $null
$utf8 = [System.Text.UTF8Encoding]::new($false, $true)
$uuidPattern = '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}'
$revisionPattern = '[0-9a-f]{64}'
$filePattern = '\Aziq-' + $uuidPattern + '-' + $revisionPattern + '-(mobile|desktop)\.jpg\z'

function Assert-LocalItem([string]$Path, [bool]$Directory) {
    $attr = [System.IO.File]::GetAttributes($Path)
    if (($attr -band [System.IO.FileAttributes]::ReparsePoint) -or
        $attr.HasFlag([System.IO.FileAttributes]::Directory) -ne $Directory) { throw 'path' }
}

function Get-PreviewFile([string]$Kind) {
    $name = 'ziq-' + $Id + '-' + $Revision + '-' + $Kind + '.jpg'
    if ($name -cnotmatch $filePattern) { throw 'name' }
    return [System.IO.Path]::Combine($work, $name)
}

function Remove-OwnPreviews {
    $count = 0
    if ([System.IO.Directory]::Exists($work)) {
        Assert-LocalItem $work $true
        foreach ($path in [System.IO.Directory]::EnumerateFiles($work, 'ziq-*.jpg')) {
            $name = [System.IO.Path]::GetFileName($path)
            if ($name -cnotmatch $filePattern) { continue }
            if ($Id -and !$name.StartsWith("ziq-$Id-$Revision-", [System.StringComparison]::Ordinal)) { continue }
            Assert-LocalItem $path $false
            [System.IO.File]::Delete($path)
            $count++
        }
    }
    return @{removed=$count}
}

function Set-EditorAuthorization {
    $path = [System.IO.Path]::Combine($homeDir, 'token.dpapi')
    Assert-LocalItem $path $false
    $length = [System.IO.FileInfo]::new($path).Length
    if ($length -lt 1 -or $length -gt 16384) { throw 'key' }
    $plain = $null
    try {
        $plain = [System.Security.Cryptography.ProtectedData]::Unprotect(
            [System.IO.File]::ReadAllBytes($path), $null,
            [System.Security.Cryptography.DataProtectionScope]::CurrentUser)
        $key = $utf8.GetString($plain)
        if ($key -cnotmatch '\A[0-9a-f]{64}\z') { throw 'key' }
        $client.DefaultRequestHeaders.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $key)
    } finally {
        if ($null -ne $plain) { [System.Array]::Clear($plain, 0, $plain.Length) }
        $key = $null
    }
}

function Invoke-PhotoEditor([string]$Operation, [hashtable]$Payload) {
    $script:failure = 'Zahtjev nije potvrden. Provjeri red prije nove odluke.'
    $json = ConvertTo-Json -InputObject @{op=$Operation; p=$Payload} -Compress -Depth 5
    $body = [System.Net.Http.StringContent]::new($json, $utf8, 'application/json')
    $response = $null
    try {
        $response = $client.PostAsync('https://www.zadariq.city/api/photo-editor', $body).GetAwaiter().GetResult()
        if ([int]$response.StatusCode -ne 200) {
            $script:failure = 'Foto urednik HTTP ' + [int]$response.StatusCode + '. Provjeri red prije nove odluke.'
            throw 'status'
        }
        $contentType = $response.Content.Headers.ContentType.MediaType
        $bytes = $response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
        if ($Operation -eq 'preview') {
            if ($contentType -ne 'image/jpeg') { throw 'type' }
            return ,$bytes
        }
        if ($contentType -ne 'application/json') { throw 'type' }
        $text = $utf8.GetString($bytes)
        if (!$text.TrimStart().StartsWith('{') -or $text.Contains($client.DefaultRequestHeaders.Authorization.Parameter)) {
            throw 'response'
        }
        $result = ConvertFrom-Json -InputObject $text
        if ($result.PSObject.Properties['error']) {
            if ([string]$result.error -cmatch '\A(400|401|404|409|422)\z') {
                $script:failure = 'Foto urednik ' + [string]$result.error + '. Provjeri red prije nove odluke.'
            }
            throw 'api'
        }
        return $result
    } finally {
        if ($null -ne $response) { $response.Dispose() }
        $body.Dispose()
    }
}

function Get-PhotoQueue {
    $q = Invoke-PhotoEditor 'queue' @{}
    if ($q.pending -isnot [array] -or $q.nextReady -isnot [bool] -or
        [string]$q.nextMonday -cnotmatch '\A[0-9]{4}-[0-9]{2}-[0-9]{2}\z' -or
        [string]$q.held -cnotmatch '\A[0-9]+\z') { throw 'queue' }
    foreach ($row in $q.pending) {
        if ($row.id -cnotmatch ('\A' + $uuidPattern + '\z') -or $row.revision -cnotmatch ('\A' + $revisionPattern + '\z') -or
            $row.hasMobile -isnot [bool] -or $row.hasDesktop -isnot [bool] -or $row.title -isnot [string]) { throw 'queue' }
    }
    return $q
}

function Get-PhotoPreview([string]$Kind) {
    $bytes = Invoke-PhotoEditor 'preview' @{id=$Id; revision=$Revision; format=$Kind}
    $script:failure = 'Neispravan JPG ili dimenzije pregleda.'
    if ($bytes.Length -lt 24 -or $bytes.Length -gt 1350000 -or $bytes[0] -ne 255 -or
        $bytes[1] -ne 216 -or $bytes[-2] -ne 255 -or $bytes[-1] -ne 217) { throw 'jpeg' }
    # Check JPEG frame headers without invoking a viewer or executing any content.
    $seen = $false
    $i = 2
    while ($i + 4 -lt [Math]::Min(65536, $bytes.Length - 2)) {
        if ($bytes[$i] -ne 255) { throw 'marker' }
        $marker = $bytes[$i + 1]
        $size = [int]$bytes[$i + 2] * 256 + $bytes[$i + 3]
        if ($size -lt 2 -or $i + 2 + $size -ge $bytes.Length - 2) { throw 'size' }
        if ($marker -eq 192 -or $marker -eq 194) {
            if ($seen -or $size -lt 11) { throw 'frame' }
            $h = [int]$bytes[$i + 5] * 256 + $bytes[$i + 6]
            $w = [int]$bytes[$i + 7] * 256 + $bytes[$i + 8]
            if (($Kind -eq 'mobile' -and ($w -ne 1440 -or $h -ne 3200)) -or
                ($Kind -eq 'desktop' -and ($w -ne 3840 -or $h -ne 2160))) { throw 'dimensions' }
            $seen = $true
        }
        if ($marker -eq 218 -and $size -ge 8 -and $seen) { return ,$bytes }
        $i += $size + 2
    }
    throw 'jpeg'
}

function Assert-Downloaded([string]$Path, [byte[]]$ServerBytes) {
    $script:failure = 'Lokalni pregled nedostaje ili se promijenio. Ponovno preuzmi i provjeri kadar.'
    Assert-LocalItem $work $true
    Assert-LocalItem $Path $false
    $file = [System.IO.File]::OpenRead($Path)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        if ($file.Length -ne $ServerBytes.Length -or
            [Convert]::ToBase64String($sha.ComputeHash($file)) -cne [Convert]::ToBase64String($sha.ComputeHash($ServerBytes))) {
            throw 'mismatch'
        }
    } finally {
        $sha.Dispose()
        $file.Dispose()
    }
}

try {
    [Console]::OutputEncoding = $utf8
    if (@('queue','preview','approve','hold','clean') -cnotcontains $Op) { throw 'op' }
    if ($Op -eq 'queue' -and $PSBoundParameters.Count -ne 1) { throw 'queue' }
    if ($Op -ne 'queue' -and ($Op -ne 'clean' -or $PSBoundParameters.Count -gt 1)) {
        if ($Id -cnotmatch ('\A' + $uuidPattern + '\z') -or $Revision -cnotmatch ('\A' + $revisionPattern + '\z')) { throw 'target' }
    }
    if (($Op -eq 'preview' -and @('desktop','mobile') -cnotcontains $Format) -or
        ($Op -ne 'preview' -and $PSBoundParameters.ContainsKey('Format')) -or
        ($Op -eq 'hold' -and @('privacy','credit','quality','rights','links','other') -cnotcontains $Reason) -or
        ($Op -ne 'hold' -and $PSBoundParameters.ContainsKey('Reason'))) { throw 'options' }
    $hasTitle = $PSBoundParameters.ContainsKey('Title')
    if ($hasTitle -and ($Op -ne 'approve' -or $Title.Length -gt 70 -or
        $Title -match '[\p{Cc}\p{Cs}\u2028\u2029]' -or $Title -notmatch '[^\s\p{Cf}]')) { throw 'title' }

    $failure = 'Provjeri privatnu mapu foto-urednik.'
    $root = $env:LOCALAPPDATA
    if ($root -notmatch '\A[A-Z]:\\' -or $root -ne [System.Environment]::GetFolderPath('LocalApplicationData')) { throw 'local' }
    $tools = [System.IO.Path]::Combine($root, 'ZadarIQ-tools')
    $homeDir = [System.IO.Path]::Combine($tools, 'foto-urednik')
    $work = [System.IO.Path]::Combine($homeDir, 'previews')
    Assert-LocalItem $root $true
    Assert-LocalItem $tools $true
    Assert-LocalItem $homeDir $true
    if ($Op -eq 'clean') {
        ConvertTo-Json -InputObject (Remove-OwnPreviews) -Compress
        return
    }

    $failure = 'Provjeri lokalnu zastitu kljuca i Windows korisnika.'
    Add-Type -AssemblyName System.Security
    Add-Type -AssemblyName System.Net.Http
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
    $handler = [System.Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $handler.UseCookies = $false
    $handler.UseDefaultCredentials = $false
    $client = [System.Net.Http.HttpClient]::new($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(30)
    $client.MaxResponseContentBufferSize = 2097152
    Set-EditorAuthorization

    switch ($Op) {
        'queue' {
            $result = Get-PhotoQueue
        }
        'preview' {
            $bytes = Get-PhotoPreview $Format
            $failure = 'Pregled nije spremljen. Provjeri lokalnu mapu.'
            $null = [System.IO.Directory]::CreateDirectory($work)
            Assert-LocalItem $work $true
            $path = Get-PreviewFile $Format
            if ([System.IO.File]::Exists($path)) {
                Assert-Downloaded $path $bytes
            } else {
                $file = [System.IO.File]::Open($path, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
                try { $file.Write($bytes, 0, $bytes.Length) } finally { $file.Dispose() }
            }
            Write-Output $path
            return
        }
        'hold' {
            $result = Invoke-PhotoEditor 'hold' @{id=$Id; revision=$Revision; reason=$Reason}
            if ($result.id -cne $Id -or $result.held -isnot [bool] -or !$result.held) { throw 'hold' }
        }
        'approve' {
            $q = Get-PhotoQueue
            $failure = 'Rad nije dostupan za ovu reviziju. Provjeri red, dopustenje i naslov.'
            $rows = @($q.pending | Where-Object { $_.id -ceq $Id -and $_.revision -ceq $Revision })
            if ($rows.Count -ne 1) { throw 'revision' }
            $row = $rows[0]
            if ($row.consentVersion -cne 'personal-v3' -or !($row.hasMobile -or $row.hasDesktop) -or
                $hasTitle -ne [string]::IsNullOrEmpty($row.title)) { throw 'approval' }
            foreach ($kind in @('mobile','desktop')) {
                if (($kind -eq 'mobile' -and $row.hasMobile) -or ($kind -eq 'desktop' -and $row.hasDesktop)) {
                    $failure = 'Prvo preuzmi i vizualno provjeri sve kadrove za ovu reviziju.'
                    $path = Get-PreviewFile $kind
                    Assert-LocalItem $work $true
                    Assert-LocalItem $path $false
                    Assert-Downloaded $path (Get-PhotoPreview $kind)
                }
            }
            $payload = @{id=$Id; revision=$Revision}
            if ($hasTitle) { $payload.title = $Title.Trim() }
            $result = Invoke-PhotoEditor 'approve' $payload
            if ($result.id -cne $Id -or !$result.publishedAt -or !$result.title) { throw 'approval' }
        }
    }
    ConvertTo-Json -InputObject $result -Depth 8 -Compress
} catch {
    # Avoid logging exception objects, request headers, response bodies or submissions on errors.
    [Console]::Error.WriteLine($failure)
    exit 1
} finally {
    if ($null -ne $client) { $client.Dispose() }
    if ($null -ne $handler) { $handler.Dispose() }
}
