#!/bin/sh
set -eu
case "$1 $2" in
  'login --remote')
    test "$AWS_EC2_METADATA_DISABLED" = true
    test -z "${AWS_ACCESS_KEY_ID-}"
    printf 'https://us-east-1.signin.aws.amazon.com/v1/authorize?synthetic=1\n\nEnter the authorization code displayed in your browser: '
    read -r code
    test "$code" = 'synthetic-code' || test "$code" = "$(printf '%02264d' 0)"
    if [ "${NED_AWS_TEST_FAILURE-}" = exchange ]; then
      printf 'private CLI diagnostic: %s\n' "$code" >&2
      exit 1
    fi
    ;;
  'configure export-credentials')
    if [ "${NED_AWS_TEST_FAILURE-}" = credentials ]; then
      printf 'private CLI diagnostic: mock-console-secret\n' >&2
      printf 'invalid credentials JSON\n'
      exit 0
    fi
    if [ -n "${AWS_LOGIN_CACHE_DIRECTORY-}" ]; then
      /bin/mkdir -p "$AWS_LOGIN_CACHE_DIRECTORY"
      if [ ! -f "$AWS_LOGIN_CACHE_DIRECTORY/01234567890123456789.json" ]; then
        printf '[default]\nlogin_session = mock\n' > "$AWS_CONFIG_FILE"
        printf '{"refreshToken":"mock-refresh-private","dpopKey":"mock-key-private"}' > "$AWS_LOGIN_CACHE_DIRECTORY/01234567890123456789.json"
      fi
    fi
    printf '{"Version":1,"AccessKeyId":"mock-console-key","SecretAccessKey":"mock-console-secret","SessionToken":"mock-console-session","Expiration":"2099-01-01T00:00:00Z"}\n'
    ;;
  'sts get-caller-identity')
    if [ -z "${AWS_SESSION_TOKEN-}" ]; then
      test "$AWS_EC2_METADATA_DISABLED" = true
      case "$AWS_ACCESS_KEY_ID" in
        AKIA0000000000000001)
          test "$AWS_SECRET_ACCESS_KEY" = "$(printf '%040d' 1)"
          printf '{"Account":"123456789012","Arn":"arn:aws:iam::123456789012:user/ned/workload"}\n'
          ;;
        AKIA0000000000000002) printf '{"Account":"123456789012","Arn":"arn:aws:iam::123456789012:root"}\n' ;;
        *) exit 1 ;;
      esac
      exit 0
    fi
    test "$AWS_SESSION_TOKEN" = 'mock-console-session'
    case "${NED_AWS_TEST_FAILURE-}" in
      verify)
        printf 'private CLI diagnostic: %s\n' "$AWS_SESSION_TOKEN" >&2
        exit 1
        ;;
      root)
        printf '{"Account":"123456789012","Arn":"arn:aws:iam::123456789012:root"}\n'
        ;;
      *)
        printf '{"Account":"123456789012","Arn":"arn:aws:sts::123456789012:assumed-role/Observer/Test"}\n'
        ;;
    esac
    ;;
  *) exit 1 ;;
esac
