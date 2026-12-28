
# TLS setup for the localhost Express server

The portal server can be started with HTTP or HTTPS. HTTPS requires a private
key and a certificate for the server hostname.

The repository does not include certificates or private keys. The `certs/`
directory is excluded in `.gitignore` because private keys and machine-specific
certificate trust are not source code and must not be published to GitHub.
Each developer or server operator must create or securely distribute the
certificates for the local machine.


## Start the server

The project uses HTTPS when the `-s` or `--secure` command-line option is set:

```powershell
npm start -- --secure
```

The server then loads:

* `certs/localhost.key` as the HTTPS private key
* `certs/localhost.crt` as the HTTPS certificate

It opens `https://localhost:3123/` by default. Use `--port 8443` to select a
different port.

The server implementation uses Node.js `https.createServer()` with these files;
no certificate or HTTPS middleware configuration is needed in Express routes.
Start HTTP again by omitting `--secure`.


## Create a local certificate authority

OpenSSL must be installed and available on `PATH`. The following PowerShell
commands create a private development certificate authority (CA) in the
`certs/` directory.

```powershell
Set-Location certs
openssl genrsa -out rootCA.key 2048
```

Create `rootCA.cnf` in `certs/` with:

```ini
[req]
distinguished_name = dn
x509_extensions = v3_ca
prompt = no

[dn]
C = DE
O = HomeDing Development
CN = HomeDing Development Root CA

[v3_ca]
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid:always,issuer
basicConstraints = critical, CA:TRUE
keyUsage = critical, digitalSignature, cRLSign, keyCertSign
```

Create the root certificate:

```powershell
openssl req -x509 -new -nodes -sha256 -days 3650 `
  -key rootCA.key `
  -out rootCA.crt `
  -config rootCA.cnf
```

The root key must remain private. `rootCA.crt` is the public certificate that
must be trusted by browsers and operating systems on machines that use this
development CA.

To inspect the root certificate:

```powershell
openssl x509 -in rootCA.crt -text -noout
```


## Trust the root certificate

On Windows, import `rootCA.crt` into **Trusted Root Certification Authorities**
for the current user:

1. Start `certmgr.msc`.
2. Open **Trusted Root Certification Authorities**.
3. Open **Certificates**, then **All Tasks > Import**.
4. Select `rootCA.crt` and complete the import.

Alternatively, use an elevated PowerShell prompt:

```powershell
Import-Certificate -FilePath "$PWD\rootCA.crt" `
  -CertStoreLocation "Cert:\LocalMachine\Root"
```

Restart the browser after changing the certificate store. This CA should only
be trusted on development machines. Do not import a private or shared CA
certificate into systems that also require strict production trust.


## Create the localhost site certificate

Create `localhost.cnf` in `certs/` with the site identity:

```ini
[req]
distinguished_name = dn
req_extensions = v3_req
prompt = no

[dn]
C = DE
O = HomeDing Development
CN = localhost

[v3_req]
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = localhost.com
DNS.3 = dev.localhost.com
IP.1 = 127.0.0.1
IP.2 = ::1
```

Create the private key and certificate signing request:

```powershell
openssl genrsa -out localhost.key 2048
openssl req -new -sha256 `
  -key localhost.key `
  -out localhost.csr `
  -config localhost.cnf
```

The extension file `v3.txt` or `v3.cnf` must require the hostname in the Subject
Alternative Name. The existing `v3.cnf` can be used:

```text
authorityKeyIdentifier=keyid,issuer
basicConstraints=CA:FALSE
keyUsage=digitalSignature,nonRepudiation,keyEncipherment,dataEncipherment
subjectAltName=@alt_names

[alt_names]
DNS.1=localhost
DNS.2=localhost.com
DNS.3=dev.localhost.com
IP.1=127.0.0.1
IP.2=::1
```

Sign the site certificate with the development root CA:

```powershell
openssl x509 -req -in localhost.csr `
  -CA rootCA.crt `
  -CAkey rootCA.key `
  -CAcreateserial `
  -days 365 `
  -sha256 `
  -extfile v3.cnf `
  -out localhost.crt
```

Inspect and verify the generated certificate:

```powershell
openssl x509 -in localhost.crt -text -noout
openssl verify -CAfile rootCA.crt -verify_hostname localhost localhost.crt
```

The verification command must report that `localhost.crt` is valid for
`localhost`.


## Restart and test

After creating or replacing `certs/localhost.key` and
`certs/localhost.crt`, return to the repository root and start the server:

```powershell
Set-Location ..
npm start -- --secure
```

Open `https://localhost:3123/`. The browser should show a secure connection
because both the site certificate and its root CA are trusted locally. A
certificate warning means the CA is not trusted, the hostname does not match
the certificate, or the certificate has expired.


## Further information

* <https://www.feistyduck.com/library/openssl-cookbook/online/>
* <https://wiki.openssl.org/index.php/Main_Page>
* <https://www.openssl.org/docs/manmaster/man1/openssl.html>

