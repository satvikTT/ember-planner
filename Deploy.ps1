$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$id=Read-Host 'New Firebase project ID'
$mail=Read-Host 'Your Google sign-in email'
if ($id -cnotmatch '^[a-z][a-z0-9-]{4,28}[a-z0-9]$' -or $mail -notmatch '^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+$'){throw 'Check project ID and email'}
(Get-Content rules.template -Raw).Replace('OWNER_EMAIL',$mail.Trim()) | Set-Content firestore.rules -Encoding ascii
npx.cmd --yes firebase-tools login
if ($LASTEXITCODE -ne 0){throw 'Firebase login failed'}
npx.cmd --yes firebase-tools deploy --only "firestore:rules,hosting" --project $id
