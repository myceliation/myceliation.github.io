# Creates github.com/myceliation/myceliation.github.io if it does not exist yet.
# Uses the GitHub CLI if installed; otherwise the token Git already has cached
# for github.com (Git Credential Manager). Nothing is stored or printed.
# License: Viral Public License.
param([string]$Owner = "myceliation", [string]$Repo = "myceliation.github.io")
$ErrorActionPreference = "Stop"
$desc = "Central index, webring hub and archive for myceliation. One data file, many views. VPL."
if (Get-Command gh -ErrorAction SilentlyContinue) {
  gh repo create "$Owner/$Repo" --public --description $desc --homepage "https://$Repo/"
  exit $LASTEXITCODE
}
$cred = "protocol=https`nhost=github.com`n`n" | git credential fill 2>$null
$token = ($cred | Where-Object { $_ -like "password=*" }) -replace "^password=", ""
if (-not $token) { Write-Host "No cached GitHub login found. Run any git push to github.com once, sign in, then run this again."; exit 1 }
$headers = @{ Authorization = "token $token"; "User-Agent" = "myceliation-push"; Accept = "application/vnd.github+json" }
$body = @{ name = $Repo; description = $desc; homepage = "https://$Repo/"; has_wiki = $false } | ConvertTo-Json
try {
  Invoke-RestMethod -Method Post -Uri "https://api.github.com/user/repos" -Headers $headers -Body $body -ContentType "application/json" | Out-Null
  Write-Host "Created $Owner/$Repo"
  exit 0
} catch {
  Write-Host "Could not create the repository: $($_.Exception.Message)"
  exit 1
}
