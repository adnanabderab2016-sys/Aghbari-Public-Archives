# Security quarantine — AlAmeri PostgreSQL backup

- The backup archive was removed from the current public repository head.
- The source-library builder and archive inspector no longer download, extract, index, or package the backup.
- Public build output now has a fail-closed scan for backup/dump filenames before artifacts are uploaded.
- The historical extracted-project Actions artifact and known source-master artifacts were deleted; the deletion workflow verified the known artifact IDs were absent.
- Current source verification no longer requires or inspects a database dump.
- Older Git commits may still retain the original blob. No force-push or history rewrite was performed, so historical purge and GitHub cache removal are not claimed complete.
- Treat any credentials or personal information that may have been present in the old dump as potentially exposed; rotate affected credentials through their owners' secure channels.
