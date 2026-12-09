<template>
    <a v-bind="link(to)"><slot /></a>
</template>

<script setup>
import { useNavigation } from '../navigation'

defineProps({ to: String })

const { link } = useNavigation()
</script>
