function shipfe($name, $msg, [string[]]$files) {

     if (-not $name -or -not $msg) {
        Write-Host "Provide both Branch Name and Message !" -ForegroundColor Red
        return
    }
    git checkout -b $name
    if ($LASTEXITCODE -ne 0) { Write-Host "Create branch failed !" -ForegroundColor Red; return }
    
    if ($files) {git add $files} else {git add -A}

    git commit -m $msg
    if ($LASTEXITCODE -ne 0) { Write-Host "Commit failed !" -ForegroundColor Red; return }

    git push origin $name
    if ($LASTEXITCODE -ne 0) { Write-Host "Push failed !" -ForegroundColor Red; return }

    git checkout master

    Write-Host "Push Successful 🚀" -ForegroundColor Green
    $merged = $false
    $attempts = 0
    $dotCount = 0

    while (-not $merged) {
        $attempts++
        $dots = "." * ($dotCount % 4)
        $padding = " " * (3 - ($dotCount % 4))

        Write-Host "`rChecking for remote update$dots$padding" -ForegroundColor Yellow -NoNewline

        if ($attempts % 25 -eq 0) {
        git fetch origin master --quiet

        # $localRev = git rev-parse master
        # $remoteRev = git rev-parse origin/master
        $behind = [int](git rev-list --count master..origin/master)

        if ($behind -gt 0) {
            git pull origin master
            Write-Host "✅ Local master synced " -ForegroundColor Green
            $merged = $true
        } else {
            if ($attempts -gt 6000) {
                Write-Host "❌ GitHub Timeout ⌛" -ForegroundColor Red
                break
                }
            }
        }
    $dotCount++
    Start-Sleep -Milliseconds 100
    }
    if($merged){
        git branch -d $name
        Write-Host "Local branch '$name' Deleted" -ForegroundColor Green
    } else {
        Write-Host "Branch '$name' Delete failed due to merge failure" -ForegroundColor Red
    }

}