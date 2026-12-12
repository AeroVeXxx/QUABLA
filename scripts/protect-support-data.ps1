param([Parameter(Mandatory)][string]$Directory)

$ErrorActionPreference = 'Stop'
$owner = [Security.Principal.WindowsIdentity]::GetCurrent().User
$system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')

function Set-PrivateAcl([string]$Path, [bool]$Inherit) {
    if ([IO.File]::GetAttributes($Path) -band [IO.FileAttributes]::ReparsePoint) {
        throw "Support data cannot use a reparse point: $Path"
    }
    $acl = if ($Inherit) { [IO.Directory]::GetAccessControl($Path) } else { [IO.File]::GetAccessControl($Path) }
    $acl.SetAccessRuleProtection($true, $false)
    foreach ($rule in $acl.GetAccessRules($true, $false, [Security.Principal.SecurityIdentifier])) {
        $acl.RemoveAccessRuleSpecific($rule)
    }
    $inheritance = if ($Inherit) {
        [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
    } else {
        [Security.AccessControl.InheritanceFlags]::None
    }
    foreach ($identity in @($owner, $system)) {
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
            $identity, 'FullControl', $inheritance, 'None', 'Allow'
        ))
    }
    if ($Inherit) { [IO.Directory]::SetAccessControl($Path, $acl) } else { [IO.File]::SetAccessControl($Path, $acl) }
}

Set-PrivateAcl -Path $Directory -Inherit $true
foreach ($file in @('owner-key.txt', 'support.sqlite', 'support.sqlite-wal', 'support.sqlite-shm', 'support.sqlite-journal')) {
    $path = Join-Path -Path $Directory -ChildPath $file
    if (Test-Path -LiteralPath $path) { Set-PrivateAcl -Path $path -Inherit $false }
}
