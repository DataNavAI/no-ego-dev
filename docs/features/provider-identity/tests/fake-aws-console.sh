#!/bin/sh
set -eu
case "$1 $2" in
  'login --remote')
    test "$AWS_EC2_METADATA_DISABLED" = true
    test -z "${AWS_ACCESS_KEY_ID-}"
    printf 'https://us-east-1.signin.aws.amazon.com/v1/authorize?synthetic=1\n\nEnter the authorization code displayed in your browser: '
    read -r code
    test "$code" = 'synthetic-code'
    ;;
  'configure export-credentials')
    printf '{"Version":1,"AccessKeyId":"mock-console-key","SecretAccessKey":"mock-console-secret","SessionToken":"mock-console-session","Expiration":"2099-01-01T00:00:00Z"}\n'
    ;;
  'sts get-caller-identity')
    test "$AWS_SESSION_TOKEN" = 'mock-console-session'
    printf '{"Account":"123456789012","Arn":"arn:aws:sts::123456789012:assumed-role/Observer/Test"}\n'
    ;;
  *) exit 1 ;;
esac
